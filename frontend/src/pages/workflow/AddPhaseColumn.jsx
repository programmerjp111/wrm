import Icon from '../../components/common/Icon';

export default function AddPhaseColumn({ onAdd }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      className="d-flex flex-column align-items-center justify-content-center flex-shrink-0 rounded-3 border border-2 border-dashed border-secondary bg-transparent text-muted fw-semibold"
      style={{ width: 300, minHeight: 84 }}
    >
      <span className="d-flex align-items-center gap-2">
        <Icon name="plus" className="fs-4" /> Add New Phase
      </span>
    </button>
  );
}
