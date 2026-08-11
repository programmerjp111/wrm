import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Icon from '../../components/common/Icon';
import Badge from '../../components/common/Badge';
import { stepActors, stepKinds } from '../../mock/workflow';

export default function StepRow({ step, index, editable, onEdit, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: step.id,
    disabled: !editable,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  const actor = stepActors[step.actor];
  const kind = stepKinds[step.kind];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="d-flex align-items-center gap-3 bg-white rounded-3 p-3 mb-2 border border-secondary border-opacity-25"
    >
      {editable && (
        <span
          {...attributes}
          {...listeners}
          className="btn btn-icon btn-sm btn-light text-secondary flex-shrink-0"
          style={{ cursor: 'grab', touchAction: 'none' }}
          title="Drag to reorder step"
        >
          <Icon name="dots-square" className="fs-5" />
        </span>
      )}

      <div className="fw-bold text-muted flex-shrink-0" style={{ width: 18 }}>{index + 1}</div>

      <span className="badge badge-light fw-semibold flex-shrink-0">{kind?.label}</span>

      <div className="flex-grow-1 min-w-0">
        <div className="fw-bold text-dark fs-7">{step.title}</div>
        {step.note && <div className="text-muted fs-8 mt-1">{step.note}</div>}
      </div>

      <Badge tone={actor?.tone} className="flex-shrink-0">{actor?.label}</Badge>

      {editable && (
        <div className="d-flex align-items-center gap-3 flex-shrink-0">
          <span className="text-primary fw-semibold fs-7" role="button" onClick={() => onEdit(step)}>
            Edit
          </span>
          <span className="text-muted" role="button" onClick={() => onDelete(step.id)} title="Delete step">
            <Icon name="cross" className="fs-4" />
          </span>
        </div>
      )}
    </div>
  );
}
