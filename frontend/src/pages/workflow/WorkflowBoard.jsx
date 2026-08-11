import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  DndContext, DragOverlay, PointerSensor, useSensor, useSensors,
  closestCenter, pointerWithin,
} from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { useWorkflowEditor, genId } from './WorkflowEditorContext';
import PhaseColumn from './PhaseColumn';
import AddPhaseColumn from './AddPhaseColumn';
import PhaseFormModal from './PhaseFormModal';
import StageFormModal from './StageFormModal';
import { StagePreview, PhasePreview } from './DragPreviews';

function resolveContainerId(id, phases) {
  if (phases.some((p) => p.id === id)) return id;
  const phase = phases.find((p) => p.stages.some((s) => s.id === id));
  return phase ? phase.id : null;
}

// Dragging a whole phase column should only ever consider other phase
// columns as drop targets — mixing in the (much smaller, nested) stage
// card rects is what made column reordering feel unpredictable. Stage
// drags keep pointerWithin first since it tracks the cursor more directly
// than closest-center once cards start shuffling under it.
function makeCollisionDetection(phases) {
  return function collisionDetectionStrategy(args) {
    const activeType = args.active.data.current?.type;

    if (activeType === 'phase') {
      const phaseIds = new Set(phases.map((p) => p.id));
      const phaseContainers = args.droppableContainers.filter((c) => phaseIds.has(c.id));
      return closestCenter({ ...args, droppableContainers: phaseContainers });
    }

    const pointerHits = pointerWithin(args);
    return pointerHits.length > 0 ? pointerHits : closestCenter(args);
  };
}

// Column reordering only ever needs to move left/right — locking the
// vertical axis keeps the dragged column from drifting and feeling loose.
function restrictPhaseToHorizontalAxis({ transform, active }) {
  if (active?.data.current?.type === 'phase') {
    return { ...transform, y: 0 };
  }
  return transform;
}

export default function WorkflowBoard() {
  const { workflowId } = useParams();
  const navigate = useNavigate();
  const { workflow, phases, setPhases, editable } = useWorkflowEditor();

  const [activeDragItem, setActiveDragItem] = useState(null);
  const [phaseModal, setPhaseModal] = useState(null); // { mode: 'add' | 'edit', phase? }
  const [stageModalPhaseId, setStageModalPhaseId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  function handleDragStart(event) {
    const { active } = event;
    const type = active.data.current?.type;
    if (type === 'phase') {
      const phase = phases.find((p) => p.id === active.id);
      if (phase) setActiveDragItem({ type, phase });
    } else if (type === 'stage') {
      for (const p of phases) {
        const stage = p.stages.find((s) => s.id === active.id);
        if (stage) { setActiveDragItem({ type, stage }); break; }
      }
    }
  }

  function handleDragOver(event) {
    const { active, over } = event;
    if (!over || active.data.current?.type !== 'stage') return;

    const activeContainer = resolveContainerId(active.id, phases);
    const overContainer = resolveContainerId(over.id, phases);
    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setPhases((prev) => {
      const fromPhase = prev.find((p) => p.id === activeContainer);
      const toPhase = prev.find((p) => p.id === overContainer);
      const stage = fromPhase.stages.find((s) => s.id === active.id);
      if (!stage) return prev;

      const overIndex = toPhase.stages.findIndex((s) => s.id === over.id);
      const insertAt = overIndex >= 0 ? overIndex : toPhase.stages.length;

      return prev.map((p) => {
        if (p.id === activeContainer) {
          return { ...p, stages: p.stages.filter((s) => s.id !== active.id) };
        }
        if (p.id === overContainer) {
          const next = [...p.stages];
          next.splice(insertAt, 0, stage);
          return { ...p, stages: next };
        }
        return p;
      });
    });
  }

  function handleDragEnd(event) {
    setActiveDragItem(null);
    const { active, over } = event;
    if (!over) return;
    const type = active.data.current?.type;

    if (type === 'phase') {
      const overPhaseId = resolveContainerId(over.id, phases);
      if (!overPhaseId || active.id === overPhaseId) return;
      setPhases((prev) => {
        const oldIndex = prev.findIndex((p) => p.id === active.id);
        const newIndex = prev.findIndex((p) => p.id === overPhaseId);
        if (oldIndex === -1 || newIndex === -1) return prev;
        return arrayMove(prev, oldIndex, newIndex);
      });
      return;
    }

    if (type === 'stage') {
      const container = resolveContainerId(active.id, phases);
      if (!container) return;
      setPhases((prev) => prev.map((p) => {
        if (p.id !== container) return p;
        const oldIndex = p.stages.findIndex((s) => s.id === active.id);
        const newIndex = p.stages.findIndex((s) => s.id === over.id);
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return p;
        return { ...p, stages: arrayMove(p.stages, oldIndex, newIndex) };
      }));
    }
  }

  function handleDeletePhase(phaseId) {
    setPhases((prev) => prev.filter((p) => p.id !== phaseId));
  }

  function handleSubmitPhaseForm(data) {
    if (phaseModal?.mode === 'edit') {
      setPhases((prev) => prev.map((p) => (p.id === phaseModal.phase.id ? { ...p, ...data } : p)));
    } else {
      setPhases((prev) => [...prev, { id: genId('p'), ...data, stages: [] }]);
    }
    setPhaseModal(null);
  }

  function handleCreateStage(data) {
    setPhases((prev) => prev.map((p) => {
      if (p.id !== stageModalPhaseId) return p;
      const optionNames = data.options?.length ? data.options : ['Default'];
      const newStage = {
        id: genId('s'), name: data.name, type: 'info', status: 'new',
        meta: data.description || 'Configure this stage',
        days: data.days, owner: data.agent,
        options: optionNames.map((name) => ({
          id: genId('opt'), name, groups: [{ id: genId('grp'), name: null, steps: [] }], resources: [],
        })),
        rules: [{ id: genId('rule'), trigger: 'end', label: 'Open Stage — Next Stage', isDefault: true }],
      };
      return { ...p, stages: [...p.stages, newStage] };
    }));
    setStageModalPhaseId(null);
  }

  const stageModalPhase = phases.find((p) => p.id === stageModalPhaseId);

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
        <div className="d-flex align-items-center gap-2 fs-7">
          <span className="text-primary fw-semibold" role="button" onClick={() => navigate('/workflow')}>
            <Icon name="arrow-left" className="fs-7 me-1" />Workflows
          </span>
          <span className="text-muted">/</span>
          <span className="text-dark">{workflow.name}</span>
        </div>
        <div className="d-flex align-items-center gap-3">
          <Badge tone={workflow.status === 'Published' ? 'success' : 'warning'}>{workflow.status}</Badge>
          <span className="fs-8 text-muted">Last Updated {workflow.updated}</span>
        </div>
      </div>

      <div className="d-flex align-items-center flex-wrap gap-3 rounded-3 p-4 mb-6" style={{ background: '#f5f4fb' }}>
        <div>
          <div className="fs-3 fw-bold text-dark">{workflow.name}</div>
          <div className="text-muted fs-7 mt-1">{workflow.size} • {workflow.talent}</div>
        </div>
        <div className="ms-auto d-flex align-items-center gap-2">
          {editable ? (
            <>
              <button type="button" className="btn btn-light">Edit</button>
              <button type="button" className="btn btn-light">Duplicate</button>
              <button type="button" className="btn btn-primary">Publish Workflow</button>
            </>
          ) : (
            <button type="button" className="btn btn-primary">Duplicate to Edit</button>
          )}
        </div>
      </div>

      {workflow.locked && (
        <div className="alert alert-success d-flex align-items-center py-3 mb-6">
          Published and locked — {workflow.talent} are part-way through this workflow, so nothing here can be changed.
          Press <strong className="mx-1">Duplicate to Edit</strong> to start a new draft from this version.
        </div>
      )}

      {workflow.missing && workflow.missing.length > 0 && (
        <div className="alert alert-warning d-flex align-items-center flex-wrap gap-2 py-3 mb-6">
          <strong className="me-2">{workflow.missing.length} stages are missing information</strong>
          {workflow.missing.map((m) => (
            <span key={m} className="badge badge-light-warning">{m}</span>
          ))}
        </div>
      )}

      <div className="rounded-3 p-4" style={{ background: '#f5f4fb' }}>
        <DndContext
          sensors={sensors}
          collisionDetection={makeCollisionDetection(phases)}
          modifiers={[restrictPhaseToHorizontalAxis]}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveDragItem(null)}
        >
          <div className="d-flex gap-4 align-items-start overflow-auto pb-2">
            <SortableContext items={phases.map((p) => p.id)} strategy={horizontalListSortingStrategy}>
              {phases.map((phase) => (
                <PhaseColumn
                  key={phase.id}
                  phase={phase}
                  editable={editable}
                  onOpenStage={(stage) => navigate(`/workflow/${workflowId}/stage/${stage.id}`)}
                  onEditPhase={(p) => setPhaseModal({ mode: 'edit', phase: p })}
                  onDeletePhase={handleDeletePhase}
                  onAddStage={setStageModalPhaseId}
                />
              ))}
            </SortableContext>

            {editable && <AddPhaseColumn onAdd={() => setPhaseModal({ mode: 'add' })} />}
          </div>

          <DragOverlay>
            {activeDragItem?.type === 'stage' && <StagePreview stage={activeDragItem.stage} />}
            {activeDragItem?.type === 'phase' && <PhasePreview phase={activeDragItem.phase} />}
          </DragOverlay>
        </DndContext>
      </div>

      <PhaseFormModal
        open={!!phaseModal}
        mode={phaseModal?.mode}
        initial={phaseModal?.phase}
        onClose={() => setPhaseModal(null)}
        onSubmit={handleSubmitPhaseForm}
      />

      <StageFormModal
        open={!!stageModalPhaseId}
        mode="add"
        phaseName={stageModalPhase?.name}
        onClose={() => setStageModalPhaseId(null)}
        onSubmit={handleCreateStage}
      />
    </div>
  );
}
