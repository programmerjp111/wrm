import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { toasts } from '../../../utils/toasts';
import {
  DndContext, PointerSensor, useSensor, useSensors, closestCenter,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import Badge from '../../../components/common/Badge';
import Icon from '../../../components/common/Icon';
import { useWorkflowEditor, genId } from '../WorkflowEditorContext';
import { stageTypes, stageStatusBadge, ruleTriggers } from '../../../mock/workflow';
import StageFormModal from './StageFormModal';
import StepFormModal from './StepFormModal';
import RuleFormModal from './RuleFormModal';
import OptionFormModal from './OptionFormModal';
import StepRow from './StepRow';
import ConfirmDialog from '../../../components/common/ConfirmDialog';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function StageDetail() {
  const { workflowId, stageId } = useParams();
  const navigate = useNavigate();
  const { workflow, phases, setPhases, editable, loadPhases, phasesLoading } = useWorkflowEditor();

  const [selectedOptionId, setSelectedOptionId] = useState(null);
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [optionModal, setOptionModal] = useState(null); // null | { mode: 'add' } | { mode: 'edit', opt }
  const [stepModal, setStepModal] = useState(null); // { mode, optionId, groupId, step? }
  const [ruleModal, setRuleModal] = useState(null);
  const [confirm, setConfirm] = useState(null); // { message, onConfirm }
  const filePickerOptionId = useRef(null);
  const fileInputRef = useRef(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const flatStages = phases.flatMap((p) => p.stages.map((s) => ({ ...s, phaseId: p.id, phaseName: p.name })));
  const currentIndex = flatStages.findIndex((s) => String(s.id) === stageId);
  const phase = phases.find((p) => p.stages.some((s) => String(s.id) === stageId));
  const stage = phase?.stages.find((s) => String(s.id) === stageId);

  useEffect(() => {
    if (stage) setSelectedOptionId(stage.options[0]?.id);
  }, [stage?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!stage) {
    if (phasesLoading) return null;
    return <Navigate to={`/workflow/${workflowId}`} replace />;
  }

  const prevStage = currentIndex > 0 ? flatStages[currentIndex - 1] : null;
  const nextStage = currentIndex < flatStages.length - 1 ? flatStages[currentIndex + 1] : null;
  const hasOptions = stage.options.some((o) => o.name !== 'Default');
  const selectedOption = stage.options.find((o) => o.id === selectedOptionId) || stage.options[0];
  const totalSteps = selectedOption.groups.reduce((sum, g) => sum + g.steps.length, 0);

  function goToStage(id) {
    navigate(`/workflow/${workflowId}/stage/${id}`);
  }

  function updateStage(updater) {
    setPhases((prev) => prev.map((p) => (p.id !== phase.id ? p : {
      ...p,
      stages: p.stages.map((s) => (s.id !== stage.id ? s : updater(s))),
    })));
  }

  function updateOption(optionId, updater) {
    updateStage((s) => ({ ...s, options: s.options.map((o) => (o.id !== optionId ? o : updater(o))) }));
  }

  function updateGroup(optionId, groupId, updater) {
    updateOption(optionId, (o) => ({ ...o, groups: o.groups.map((g) => (g.id !== groupId ? g : updater(g))) }));
  }

  async function handleSaveStage(data) {
    await fetch(`/api/phases/${phase.id}/stages/${stage.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        description: data.description,
        agent_id: data.agent_id,
        duration: data.days,
        options: data.options,
        rules: stage.rules,
      }),
    });
    setStageModalOpen(false);
    loadPhases();
  }

  // Options
  async function handleSubmitOption(name) {
    if (optionModal?.mode === 'edit') {
      await fetch(`/api/phases/${phase.id}/stages/${optionModal.opt.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, agent_id: null, rules: [] }),
      });
    } else {
      await fetch(`/api/phases/${phase.id}/stages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, parent_id: stage.id }),
      });
    }
    setOptionModal(null);
    loadPhases();
  }

  function handleDeleteOption(optionId) {
    if (stage.options.length <= 1) return;
    setConfirm({
      message: 'Delete this option and everything configured under it?',
      onConfirm: () => {
        const remaining = stage.options.filter((o) => o.id !== optionId);
        updateStage((s) => ({ ...s, options: remaining }));
        if (selectedOptionId === optionId) setSelectedOptionId(remaining[0]?.id);
        toasts.option.deleted();
      },
    });
  }

  // Groups
  function handleAddGroup(optionId) {
    const name = window.prompt('Group name');
    if (!name?.trim()) return;
    updateOption(optionId, (o) => ({ ...o, groups: [...o.groups, { id: genId('grp'), name: name.trim(), steps: [] }] }));
  }

  function handleRenameGroup(optionId, group) {
    const name = window.prompt('Rename group', group.name || '');
    if (!name?.trim()) return;
    updateGroup(optionId, group.id, (g) => ({ ...g, name: name.trim() }));
  }

  function handleDeleteGroup(optionId, groupId) {
    setConfirm({
      message: 'Delete this group and all its steps?',
      onConfirm: () => { updateOption(optionId, (o) => ({ ...o, groups: o.groups.filter((g) => g.id !== groupId) })); toasts.group.deleted(); },
    });
  }

  // Steps
  function handleSaveStep(data) {
    const { optionId, groupId, mode, step: original } = stepModal;
    if (mode === 'edit') {
      updateGroup(optionId, groupId, (g) => ({ ...g, steps: g.steps.map((st) => (st.id === original.id ? { ...st, ...data } : st)) }));
    } else {
      updateGroup(optionId, groupId, (g) => ({ ...g, steps: [...g.steps, { id: genId('step'), ...data }] }));
    }
    setStepModal(null);
  }

  function handleDeleteStep(optionId, groupId, stepId) {
    setConfirm({
      message: 'Delete this step?',
      onConfirm: () => { updateGroup(optionId, groupId, (g) => ({ ...g, steps: g.steps.filter((st) => st.id !== stepId) })); toasts.step.deleted(); },
    });
  }

  function handleStepDragEnd(optionId, groupId, event) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    updateGroup(optionId, groupId, (g) => {
      const oldIndex = g.steps.findIndex((st) => st.id === active.id);
      const newIndex = g.steps.findIndex((st) => st.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return g;
      return { ...g, steps: arrayMove(g.steps, oldIndex, newIndex) };
    });
  }

  // Resources
  function handleAddFolder(optionId) {
    const name = window.prompt('Folder name');
    if (!name?.trim()) return;
    updateOption(optionId, (o) => ({
      ...o, resources: [...o.resources, { id: genId('res'), kind: 'folder', name: name.trim(), meta: 'Folder · 0 files' }],
    }));
  }

  function triggerFilePicker(optionId) {
    filePickerOptionId.current = optionId;
    fileInputRef.current?.click();
  }

  function handleFilesChosen(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length || !filePickerOptionId.current) return;
    const newResources = files.map((f) => ({ id: genId('res'), kind: 'file', name: f.name, meta: formatBytes(f.size) }));
    updateOption(filePickerOptionId.current, (o) => ({ ...o, resources: [...o.resources, ...newResources] }));
  }

  function handleRemoveResource(optionId, resourceId) {
    setConfirm({
      message: 'Remove this resource?',
      onConfirm: () => updateOption(optionId, (o) => ({ ...o, resources: o.resources.filter((r) => r.id !== resourceId) })),
    });
  }

  async function persistRules(updatedRules) {
    await fetch(`/api/phases/${phase.id}/stages/${stage.id}/rules`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      // body: JSON.stringify({ rules: updatedRules.length ? updatedRules : null }),
      body: updatedRules.length ? JSON.stringify({ rules: updatedRules.length ? updatedRules : null }) : null,
    });
    updateStage((s) => ({ ...s, rules: updatedRules.length ? updatedRules : null }));
  }

  // Rules
  async function handleSaveRule(data) {
    let updatedRules;
    if (ruleModal.mode === 'edit') {
      updatedRules = (stage.rules ?? []).map((r) => (r.id === ruleModal.rule.id ? { ...r, ...data } : r));
    } else {
      const newRule = { id: `rule-${Date.now()}`, trigger: data.trigger, label: data.label };
      updatedRules = [...(stage.rules ?? []), newRule];
    }
    await persistRules(updatedRules);
    setRuleModal(null);
  }

  async function handleDeleteRule(ruleId) {
    setConfirm({
      message: 'Remove this rule?',
      onConfirm: async () => {
        const updatedRules = (stage.rules ?? []).filter((r) => r.id !== ruleId);
        await persistRules(updatedRules);
        toasts.rule.deleted();
      },
    });
  }

  const lastGroupId = selectedOption.groups[selectedOption.groups.length - 1]?.id;

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-4">
        <div className="d-flex align-items-center gap-2 fs-7 flex-wrap">
          <span className="text-primary fw-semibold" role="button" onClick={() => navigate('/workflow')}>
            Workflows
          </span>
          <span className="text-muted">/</span>
          <span className="text-primary fw-semibold" role="button" onClick={() => navigate(`/workflow/${workflowId}`)}>
            {workflow.name}
          </span>
          <span className="text-muted">/</span>
          <span className="text-muted">{phase.name}</span>
          <span className="text-muted">/</span>
          <span className="text-dark">{stage.name}</span>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-icon btn-sm btn-light"
            disabled={!prevStage}
            onClick={() => prevStage && goToStage(prevStage.id)}
            title="Previous stage"
          >
            <Icon name="arrow-left" className="fs-6" />
          </button>
          <span className="fs-8 text-muted">Stage {currentIndex + 1} of {flatStages.length}</span>
          <button
            type="button"
            className="btn btn-icon btn-sm btn-light"
            disabled={!nextStage}
            onClick={() => nextStage && goToStage(nextStage.id)}
            title="Next stage"
          >
            <Icon name="arrow-right" className="fs-6" />
          </button>
        </div>
      </div>

      <div className="card mb-6">
        <div className="card-body d-flex align-items-start flex-wrap gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h1 className="fs-3 fw-bold text-dark m-0">{stage.name}</h1>
              {stageTypes[stage.type] && <Badge tone={stageTypes[stage.type].tone}>{stageTypes[stage.type].label}</Badge>}
              {stageStatusBadge[stage.status] && <Badge tone={stageStatusBadge[stage.status].tone}>{stageStatusBadge[stage.status].label}</Badge>}
            </div>
            <div className="text-muted fs-7 mt-2">
              {hasOptions && <>{stage.options.length} options · </>}
              {totalSteps} step{totalSteps === 1 ? '' : 's'}
              {stage.owner && <> · {stage.owner}</>}
            </div>
          </div>
          {editable && (
            <button type="button" className="btn btn-light ms-auto" onClick={() => setStageModalOpen(true)}>
              <Icon name="pencil" className="fs-6 me-1" />Edit
            </button>
          )}
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          {hasOptions && (
            <div className="card mb-4">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between">
                  <div className="fw-bold text-uppercase fs-8 text-muted">Options</div>
                  {editable && (
                    <span className="text-primary fw-semibold fs-7" role="button" onClick={() => setOptionModal({ mode: 'add' })}>
                      <Icon name="plus" className="fs-7 me-1" />Add Option
                    </span>
                  )}
                </div>
                <div className="text-muted fs-8 mb-3">Each option has its own steps · agents assign one or more per talent</div>
                <div className="d-flex flex-wrap gap-2">
                  {stage.options.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`btn btn-sm ${o.id === selectedOptionId ? 'btn-dark' : 'btn-light'}`}
                      onClick={() => setSelectedOptionId(o.id)}
                    >
                      {o.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="card mb-4">
            <div className="card-body">
              {hasOptions && (
                <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom border-secondary border-opacity-25">
                  <div className="fw-bold fs-5 text-dark">{selectedOption.name}</div>
                  {editable && (
                    <div className="d-flex align-items-center gap-3">
                      <span className="text-primary fw-semibold fs-7" role="button" onClick={() => setOptionModal({ mode: 'edit', opt: selectedOption })}>Rename</span>
                      <span className="text-muted" role="button" onClick={() => handleDeleteOption(selectedOption.id)} title="Delete option">
                        <Icon name="cross" className="fs-4" />
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="d-flex align-items-center justify-content-between mb-1">
                <div className="fw-bold text-uppercase fs-8 text-muted">App Steps</div>
                {editable && (
                  <div className="d-flex align-items-center gap-3 flex-shrink-0">
                    <span className="text-primary fw-semibold fs-7" role="button" onClick={() => handleAddGroup(selectedOption.id)}>+ Add Group</span>
                    <span className="text-primary fw-semibold fs-7" role="button" onClick={() => setStepModal({ mode: 'add', optionId: selectedOption.id, groupId: lastGroupId })}>+ Add Step</span>
                  </div>
                )}
              </div>
              <div className="text-muted fs-8 mb-3">The app renders this list top to bottom · drag to reorder</div>

              {selectedOption.groups.map((group) => (
                <div key={group.id} className="mb-4">
                  {group.name && (
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <div className="fw-bold text-dark fs-7">{group.name}</div>
                      {editable && (
                        <div className="d-flex align-items-center gap-3">
                          <span className="text-primary fw-semibold fs-8" role="button" onClick={() => setStepModal({ mode: 'add', optionId: selectedOption.id, groupId: group.id })}>+ Step in group</span>
                          <span className="text-primary fw-semibold fs-8" role="button" onClick={() => handleRenameGroup(selectedOption.id, group)}>Rename</span>
                          <span className="text-muted" role="button" onClick={() => handleDeleteGroup(selectedOption.id, group.id)} title="Delete group">
                            <Icon name="cross" className="fs-5" />
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {group.steps.length === 0 ? (
                    <div className="text-muted fs-8 text-center py-4 border border-secondary border-opacity-25 rounded-3">
                      No steps {group.name ? 'in this group' : ''} yet
                    </div>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(e) => handleStepDragEnd(selectedOption.id, group.id, e)}
                    >
                      <SortableContext items={group.steps.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                        {group.steps.map((s, i) => (
                          <StepRow
                            key={s.id}
                            step={s}
                            index={i}
                            editable={editable}
                            onEdit={(st) => setStepModal({ mode: 'edit', optionId: selectedOption.id, groupId: group.id, step: st })}
                            onDelete={(id) => handleDeleteStep(selectedOption.id, group.id, id)}
                          />
                        ))}
                      </SortableContext>
                    </DndContext>
                  )}
                </div>
              ))}

              <div className="d-flex align-items-center justify-content-between mt-2 pt-4 border-top border-secondary border-opacity-25">
                <div>
                  <div className="fw-bold text-uppercase fs-8 text-muted">Resources</div>
                  <div className="text-muted fs-8">Upload resources for these steps</div>
                </div>
                {editable && (
                  <div className="d-flex align-items-center gap-3 flex-shrink-0">
                    <span className="text-primary fw-semibold fs-7" role="button" onClick={() => handleAddFolder(selectedOption.id)}>+ Add Folder</span>
                    <span className="text-primary fw-semibold fs-7" role="button" onClick={() => triggerFilePicker(selectedOption.id)}>+ Add Files</span>
                  </div>
                )}
              </div>

              {selectedOption.resources.length === 0 ? (
                <div className="text-muted fs-8 text-center py-6">No Resources Attached</div>
              ) : (
                <div className="mt-2">
                  {selectedOption.resources.map((r) => (
                    <div key={r.id} className="d-flex align-items-center gap-3 py-2 border-bottom border-secondary border-opacity-25">
                      <Icon name={r.kind === 'folder' ? 'folder' : 'file'} className="fs-3 text-muted" />
                      <div className="flex-grow-1 min-w-0">
                        <div className="fw-semibold text-dark fs-7">{r.name}</div>
                        <div className="text-muted fs-9">{r.meta}</div>
                      </div>
                      {editable && (
                        <span className="text-muted flex-shrink-0" role="button" onClick={() => handleRemoveResource(selectedOption.id, r.id)} title="Remove resource">
                          <Icon name="cross" className="fs-4" />
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card">
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between">
                <div className="fw-bold text-uppercase fs-8 text-muted">Stage Rules</div>
                {editable && (
                  <span className="text-primary fw-semibold fs-7" role="button" onClick={() => setRuleModal({ mode: 'add' })}>+ Add Rule</span>
                )}
              </div>
              <div className="text-muted fs-8 mb-3">Stage rules applied to this stage</div>

              {!stage.rules?.length && (
                <div className="text-muted fs-8 text-center py-4">No rules configured</div>
              )}

              {(stage.rules ?? []).map((r) => (
                <div key={r.id} className="border border-secondary border-opacity-25 rounded-3 p-3 mb-3">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="text-muted fw-bold fs-9 text-uppercase">{ruleTriggers[r.trigger]}</span>
                  </div>
                  <div className="fw-semibold text-dark fs-7 mb-2">{r.label}</div>
                  {editable && (
                    <div className="d-flex align-items-center gap-3">
                      <span className="text-primary fw-semibold fs-8" role="button" onClick={() => setRuleModal({ mode: 'edit', rule: r })}>Configure</span>
                      <span className="text-muted fw-semibold fs-8" role="button" onClick={() => handleDeleteRule(r.id)}>Remove</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={handleFilesChosen}
      />

      <ConfirmDialog
        open={!!confirm}
        message={confirm?.message}
        onConfirm={() => { confirm?.onConfirm(); setConfirm(null); }}
        onCancel={() => setConfirm(null)}
      />

      <StageFormModal
        open={stageModalOpen}
        mode="edit"
        initial={stage}
        onClose={() => setStageModalOpen(false)}
        onSubmit={handleSaveStage}
      />

      <StepFormModal
        open={!!stepModal}
        mode={stepModal?.mode}
        initial={stepModal?.step}
        stageName={stage.name}
        onClose={() => setStepModal(null)}
        onSubmit={handleSaveStep}
      />

      <RuleFormModal
        open={!!ruleModal}
        mode={ruleModal?.mode}
        initial={ruleModal?.rule}
        stageName={stage.name}
        phases={phases}
        onClose={() => setRuleModal(null)}
        onSubmit={handleSaveRule}
      />

      <OptionFormModal
        open={!!optionModal}
        initial={optionModal?.mode === 'edit' ? optionModal.opt : null}
        onClose={() => setOptionModal(null)}
        onSubmit={handleSubmitOption}
      />
    </div>
  );
}
