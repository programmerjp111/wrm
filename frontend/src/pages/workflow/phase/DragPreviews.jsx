import Icon from '../../../components/common/Icon';

// Pure, non-sortable renders used only inside <DragOverlay> — the overlay
// clone must not carry useSortable's own DOM ref/transform, or it fights
// the one dnd-kit assigns to the floating copy that follows the pointer.

export function StagePreview({ stage }) {
  const days = stage.duration ?? stage.days;
  const agentName = stage.agent
    ? `${stage.agent.first_name} ${stage.agent.last_name}`
    : (stage.owner || 'Unassigned');
  const meta = stage.noSteps
    ? '! No Steps yet'
    : `${days != null ? `${days} Day${days === 1 ? '' : 's'}` : 'No duration'} • ${agentName}`;

  return (
    <div
      className={`d-flex align-items-center gap-2 bg-white rounded-3 p-3 shadow-lg ${stage.noSteps ? 'border border-warning' : 'border border-primary'}`}
      style={{ width: 268, cursor: 'grabbing' }}
    >
      <span className="btn btn-icon btn-sm btn-light text-secondary flex-shrink-0">
        <Icon name="dots-square" className="fs-5" />
      </span>
      <div className="flex-grow-1 min-w-0">
        <div className="fw-bold text-dark fs-7 text-truncate">{stage.name}</div>
        <div className={`fs-8 mt-1 ${stage.noSteps ? 'text-warning fw-semibold' : 'text-muted'}`}>{meta}</div>
      </div>
    </div>
  );
}

export function PhasePreview({ phase }) {
  return (
    <div
      className="card shadow-lg border border-primary"
      style={{ width: 300, cursor: 'grabbing' }}
    >
      <div className="px-6 py-5">
        <div className="d-flex align-items-center gap-2">
          <span className="btn btn-icon btn-sm btn-light text-secondary flex-shrink-0">
            <Icon name="dots-square" className="fs-4" />
          </span>
          <div className="fw-bold text-dark fs-6 text-truncate">{phase.name}</div>
        </div>
        <div className="text-muted fs-8 mt-2" style={{ paddingLeft: 40 }}>
          {phase.duration ?? phase.days} days • {phase.stages.length} Stages
        </div>
      </div>
    </div>
  );
}
