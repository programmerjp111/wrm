import { useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toasts } from '../../../utils/toasts';
import {
  DndContext, DragOverlay, PointerSensor, useSensor, useSensors,
  closestCenter, pointerWithin,
} from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import Badge from '../../../components/common/Badge';
import Icon from '../../../components/common/Icon';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import { useWorkflowEditor } from '../WorkflowEditorContext';
import PhaseColumn from './PhaseColumn';
import AddPhaseColumn from './AddPhaseColumn';
import PhaseFormModal from './PhaseFormModal';
import StageFormModal from '../stage/StageFormModal';
import { StagePreview, PhasePreview } from './DragPreviews';

// IDs used in DnD are prefixed: 'phase-{id}' and 'stage-{id}'
const toPhaseKey = (id) => `phase-${id}`;
const rawId = (key) => String(key).replace(/^(phase|stage)-/, '');

function makeCollisionDetection(activeDragTypeRef, phases) {
  return function (args) {
    if (activeDragTypeRef.current === 'phase') {
      const phaseKeys = new Set(phases.map((p) => `phase-${p.id}`));
      const onlyPhases = args.droppableContainers.filter((c) => phaseKeys.has(String(c.id)));
      return closestCenter({ ...args, droppableContainers: onlyPhases });
    }
    const hits = pointerWithin(args);
    return hits.length > 0 ? hits : closestCenter(args);
  };
}

function restrictHorizontalForPhase({ transform, active }) {
  if (active?.data.current?.type === 'phase') return { ...transform, y: 0 };
  return transform;
}

export default function PhaseList() {
  const { workflowId } = useParams();
  const navigate = useNavigate();
  const { workflow, setWorkflow, phases, setPhases, editable, workflowId: wfId, loadPhases } = useWorkflowEditor();
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const [activeDragItem, setActiveDragItem] = useState(null);
  // Keep a ref to latest phases so handleDragEnd never reads stale closure
  const phasesRef = useRef(phases);
  phasesRef.current = phases;

  const activeDragTypeRef = useRef(null);
  const dragInitialPhaseId = useRef(null); // phase the dragged stage started in

  const [phaseModal, setPhaseModal] = useState(null);
  const [stageModalPhaseId, setStageModalPhaseId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  // ── drag start ──────────────────────────────────────────────────────────────
  function handleDragStart({ active }) {
    const type = active.data.current?.type;
    activeDragTypeRef.current = type;

    if (type === 'phase') {
      const phase = phasesRef.current.find((p) => String(p.id) === rawId(active.id));
      if (phase) setActiveDragItem({ type, phase });
    } else if (type === 'stage') {
      const sid = rawId(active.id);
      for (const p of phasesRef.current) {
        const stage = p.stages.find((s) => String(s.id) === sid);
        if (stage) {
          setActiveDragItem({ type, stage });
          dragInitialPhaseId.current = String(p.id);
          break;
        }
      }
    }
  }

  // ── drag over — live UI update for cross-phase stage moves ─────────────────
  function handleDragOver({ active, over }) {
    if (!over || activeDragTypeRef.current !== 'stage') return;

    const activeSid = rawId(active.id);
    const overKey = String(over.id);

    // Resolve target phase id from the over key
    const toId = overKey.startsWith('phase-')
      ? rawId(overKey)
      : overKey.startsWith('stage-')
        ? (() => { const p = phasesRef.current.find((p) => p.stages.some((s) => String(s.id) === rawId(overKey))); return p ? String(p.id) : null; })()
        : null;
    if (!toId) return;

    // Find which phase currently holds the active stage
    const fromPhase = phasesRef.current.find((p) => p.stages.some((s) => String(s.id) === activeSid));
    if (!fromPhase || String(fromPhase.id) === toId) return;

    const stage = fromPhase.stages.find((s) => String(s.id) === activeSid);
    const overSid = overKey.startsWith('stage-') ? rawId(overKey) : null;

    setPhases((prev) => {
      const to = prev.find((p) => String(p.id) === toId);
      if (!to) return prev;
      if (to.stages.some((s) => String(s.id) === activeSid)) return prev;

      const overIdx = overSid ? to.stages.findIndex((s) => String(s.id) === overSid) : -1;
      const insertAt = overIdx >= 0 ? overIdx : to.stages.length;

      return prev.map((p) => {
        if (String(p.id) === String(fromPhase.id))
          return { ...p, stages: p.stages.filter((s) => String(s.id) !== activeSid) };
        if (String(p.id) === toId) {
          const next = [...p.stages];
          next.splice(insertAt, 0, stage);
          return { ...p, stages: next };
        }
        return p;
      });
    });
  }

  // ── drag end ─────────────────────────────────────────────────────────────────
  async function handleDragEnd({ active, over }) {
    setActiveDragItem(null);
    activeDragTypeRef.current = null;

    if (!over) { dragOriginPhaseId.current = null; dragInitialPhaseId.current = null; return; }

    const type = active.data.current?.type;
    const latest = phasesRef.current;

    // ── phase reorder ──
    if (type === 'phase') {
      const oldIdx = latest.findIndex((p) => String(p.id) === rawId(active.id));
      const newIdx = latest.findIndex((p) => String(p.id) === rawId(over.id));
      if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return;

      const reordered = arrayMove(latest, oldIdx, newIdx);
      setPhases(reordered);

      await Promise.all(
        reordered.map((p, idx) =>
          fetch(`/api/workflows/${wfId}/phases/${p.id}/order`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sort_order: idx + 1 }),
          })
        )
      );
      return;
    }

    // ── stage reorder / move ──
    if (type === 'stage') {
      const initialPhaseId = dragInitialPhaseId.current;
      dragInitialPhaseId.current = null;

      const activeSid = rawId(active.id);

      // Find where the stage currently lives in UI state (after handleDragOver)
      const currentPhase = latest.find((p) => p.stages.some((s) => String(s.id) === activeSid));
      if (!currentPhase || !initialPhaseId) return;
      const currentPhaseId = String(currentPhase.id);

      if (initialPhaseId === currentPhaseId) {
        // ── same-phase reorder ──
        if (!String(over.id).startsWith('stage-')) return;
        const overSid = rawId(over.id);
        const oldIdx = currentPhase.stages.findIndex((s) => String(s.id) === activeSid);
        const newIdx = currentPhase.stages.findIndex((s) => String(s.id) === overSid);
        if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return;

        const reordered = arrayMove(currentPhase.stages, oldIdx, newIdx);
        setPhases((prev) => prev.map((p) =>
          String(p.id) === currentPhaseId ? { ...p, stages: reordered } : p
        ));
        await Promise.all(
          reordered.map((s, idx) =>
            fetch(`/api/phases/${currentPhaseId}/stages/${s.id}/order`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sort_order: idx + 1 }),
            })
          )
        );
      } else {
        // ── cross-phase move — handleDragOver already updated UI ──
        const sourcePhase = latest.find((p) => String(p.id) === initialPhaseId);
        if (!sourcePhase) return;

        // 1. Move stage to new phase in DB
        await fetch(`/api/phases/${initialPhaseId}/stages/${activeSid}/move`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phase_id: currentPhaseId }),
        });

        // 2. Persist sort_order for both phases
        await Promise.all([
          ...sourcePhase.stages.map((s, idx) =>
            fetch(`/api/phases/${initialPhaseId}/stages/${s.id}/order`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sort_order: idx + 1 }),
            })
          ),
          ...currentPhase.stages.map((s, idx) =>
            fetch(`/api/phases/${currentPhaseId}/stages/${s.id}/order`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sort_order: idx + 1 }),
            })
          ),
        ]);
      }
    }
  }

  // ── phase CRUD ───────────────────────────────────────────────────────────────
  async function handleDeletePhase(phaseId) {
    await fetch(`/api/workflows/${wfId}/phases/${phaseId}`, { method: 'DELETE' });
    loadPhases();
    toasts.phase.deleted();
  }

  async function handleSubmitPhaseForm(data) {
    if (phaseModal?.mode === 'edit') {
      await fetch(`/api/workflows/${wfId}/phases/${phaseModal.phase.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } else {
      const maxOrder = phases.length ? Math.max(...phases.map((p) => p.sort_order ?? 0)) : 0;
      await fetch(`/api/workflows/${wfId}/phases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, sort_order: maxOrder + 1 }),
      });
    }
    setPhaseModal(null);
    loadPhases();
  }

  async function handleCreateStage(data) {
    await fetch(`/api/phases/${stageModalPhaseId}/stages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        description: data.description,
        agent_id: data.agent_id,
        duration: data.days,
        options: data.options.map((o) => o.name),
      }),
    });
    setStageModalPhaseId(null);
    loadPhases();
  }

  async function parseJsonSafe(res) {
    const text = await res.text();
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      return { message: `Server returned non-JSON response (HTTP ${res.status}). Restart backend if routes were updated.` };
    }
  }

  async function handlePublishWorkflow() {
    setActionBusy(true);
    try {
      const res = await fetch(`/api/workflows/${wfId}/publish`, { method: 'POST' });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data.message || 'Failed to publish workflow');
      setWorkflow(data);
      setPublishConfirmOpen(false);
      toasts.success('Workflow published.');
    } catch (err) {
      toasts.error(err.message || 'Failed to publish workflow.');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleDuplicateWorkflow() {
    setActionBusy(true);
    try {
      const res = await fetch(`/api/workflows/${wfId}/duplicate`, { method: 'POST' });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data.message || 'Failed to duplicate workflow');
      toasts.success('Workflow duplicated as draft.');
      navigate(`/workflow/${data.ref_id || data.id}`);
    } catch (err) {
      toasts.error(err.message || 'Failed to duplicate workflow.');
    } finally {
      setActionBusy(false);
    }
  }

  const stageModalPhase = phases.find((p) => String(p.id) === String(stageModalPhaseId));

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
          <Badge tone={workflow.status === 'published' ? 'success' : 'warning'}>
            {workflow.status === 'published' ? 'Published' : 'Draft'}
          </Badge>
          <span className="fs-8 text-muted">Last Updated {new Date(workflow.updated_at).toLocaleString()}</span>
        </div>
      </div>

      <div className="d-flex align-items-center flex-wrap gap-3 rounded-3 p-4 mb-6" style={{ background: '#f5f4fb' }}>
        <div>
          <div className="fs-3 fw-bold text-dark">{workflow.name}</div>
          {workflow.description && <div className="text-muted fs-7 mt-1">{workflow.description}</div>}
        </div>
        <div className="ms-auto d-flex align-items-center gap-2">
          {editable ? (
            <>
              <button type="button" className="btn btn-light" disabled={actionBusy} onClick={handleDuplicateWorkflow}>
                Duplicate
              </button>
              <button type="button" className="btn btn-primary" disabled={actionBusy} onClick={() => setPublishConfirmOpen(true)}>
                Publish Workflow
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" disabled={actionBusy} onClick={handleDuplicateWorkflow}>
              Duplicate to Edit
            </button>
          )}
        </div>
      </div>

      {!editable && (
        <div className="alert alert-success d-flex align-items-center py-3 mb-6">
          Published and locked — this workflow is live. Press <strong className="mx-1">Duplicate to Edit</strong> to start a new draft.
        </div>
      )}

      <div className="rounded-3 p-4" style={{ background: '#f5f4fb' }}>
        <DndContext
          sensors={sensors}
          collisionDetection={makeCollisionDetection(activeDragTypeRef, phases)}
          modifiers={[restrictHorizontalForPhase]}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => { setActiveDragItem(null); activeDragTypeRef.current = null; dragInitialPhaseId.current = null; loadPhases(); }}
        >
          <div className="d-flex gap-4 align-items-start overflow-auto pb-2">
            <SortableContext items={phases.map((p) => toPhaseKey(p.id))} strategy={horizontalListSortingStrategy}>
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

      <ConfirmDialog
        open={publishConfirmOpen}
        title="Publish Workflow?"
        message={`Publish "${workflow.name}"? Once published, it will be locked and cannot be edited.`}
        confirmText="Yes, Publish"
        variant="primary"
        onConfirm={handlePublishWorkflow}
        onCancel={() => setPublishConfirmOpen(false)}
      />
    </div>
  );
}
