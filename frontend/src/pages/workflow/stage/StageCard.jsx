import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Icon from '../../../components/common/Icon';

export default function StageCard({ stage, onOpen, editable }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `stage-${stage.id}`,
    data: { type: 'stage' },
    disabled: !editable,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  const days = stage.duration ?? stage.days;
  const agentName = stage.agent
    ? `${stage.agent.first_name} ${stage.agent.last_name}`
    : (stage.owner || 'Unassigned');
  const meta = stage.noSteps
    ? '! No Steps yet'
    : `${days != null ? `${days} Day${days === 1 ? '' : 's'}` : 'No duration'} • ${agentName}`;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`d-flex align-items-center gap-2 w-100 min-w-0 overflow-hidden bg-white rounded-3 p-3 mb-3 shadow-sm ${stage.noSteps ? 'border border-warning' : 'border border-secondary border-opacity-25'}`}
      onClick={() => onOpen(stage)}
      role="button"
      data-testid={`stage-card-${stage.id}`}
    >
      {editable && (
        <span
          {...attributes}
          {...listeners}
          className="btn btn-icon btn-sm btn-light text-secondary flex-shrink-0"
          style={{ cursor: 'grab', touchAction: 'none' }}
          onClick={(e) => e.stopPropagation()}
          data-testid={`stage-handle-${stage.id}`}
          title="Drag to reorder stage"
        >
          <Icon name="dots-square" className="fs-5" />
        </span>
      )}
      <div className="flex-grow-1 min-w-0 overflow-hidden">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <div className="fw-bold text-dark fs-7 text-truncate flex-grow-1 min-w-0" title={stage.name}>{stage.name}</div>
          {(() => { const c = stage.options?.filter((o) => o.name !== 'Default').length ?? 0; return c >= 1 ? <span className="badge badge-light-info fs-9 flex-shrink-0">{c} Option{c > 1 ? 's' : ''}</span> : null; })()}
        </div>
        <div className={`fs-8 mt-1 text-truncate ${stage.noSteps ? 'text-warning fw-semibold' : 'text-muted'}`} title={meta}>{meta}</div>
      </div>
    </div>
  );
}
