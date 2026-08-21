import { useState } from 'react';
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Icon from '../../../components/common/Icon';
import StageCard from '../stage/StageCard';
import ConfirmDialog from '../../../components/common/ConfirmDialog';

export default function PhaseColumn({
  phase, editable, onOpenStage, onEditPhase, onDeletePhase, onAddStage,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const {
    attributes, listeners,
    setNodeRef, setActivatorNodeRef,
    transform, transition, isDragging,
  } = useSortable({
    id: `phase-${phase.id}`,
    data: { type: 'phase' },
    disabled: !editable,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, width: 300 }}
      className="card flex-shrink-0 shadow-sm"
      data-testid={`phase-card-${phase.id}`}
    >
      <ConfirmDialog
        open={confirmOpen}
        message={`Delete "${phase.name}" and all its stages? This cannot be undone.`}
        onConfirm={() => { setConfirmOpen(false); onDeletePhase(phase.id); }}
        onCancel={() => setConfirmOpen(false)}
      />

      <div className="px-6 pt-5 pb-4 border-bottom border-secondary border-opacity-25">
        <div className="d-flex align-items-center gap-2">
          {editable && (
            <span
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              className="btn btn-icon btn-sm btn-light text-secondary flex-shrink-0"
              style={{ cursor: 'grab', touchAction: 'none' }}
              data-testid={`phase-handle-${phase.id}`}
              title="Drag to reorder phase"
            >
              <Icon name="dots-square" className="fs-4" />
            </span>
          )}
          <div className="fw-bold text-dark fs-6 text-truncate flex-grow-1 min-w-0">{phase.name}</div>

          {editable && (
            <div className="position-relative flex-shrink-0">
              <div
                className="btn btn-icon btn-sm btn-light"
                onClick={() => setMenuOpen((v) => !v)}
                role="button"
                aria-label="Phase options"
              >
                <Icon name="dots-vertical" className="fs-4" />
              </div>
              {menuOpen && (
                <>
                  <div
                    className="menu menu-sub menu-sub-dropdown show position-absolute end-0 top-100 mt-1 py-2 w-150px"
                    style={{ zIndex: 50 }}
                  >
                    <div className="menu-item px-3">
                      <span className="menu-link px-3" onClick={() => { setMenuOpen(false); onEditPhase(phase); }}>
                        <Icon name="pencil" className="fs-6 me-2" />Edit
                      </span>
                    </div>
                    <div className="menu-item px-3">
                      <span className="menu-link px-3 text-danger" onClick={() => { setMenuOpen(false); setConfirmOpen(true); }}>
                        <Icon name="trash" className="fs-6 me-2" />Delete
                      </span>
                    </div>
                  </div>
                  <div
                    className="position-fixed top-0 start-0 w-100 h-100"
                    style={{ zIndex: 40 }}
                    onClick={() => setMenuOpen(false)}
                  />
                </>
              )}
            </div>
          )}
        </div>

        <div className="text-muted fs-8 mt-2" style={{ paddingLeft: editable ? 40 : 0 }}>
          {phase.duration} days • {phase.stages.length} Stages
        </div>
      </div>

      <div className="card-body pt-4">
        <SortableContext items={phase.stages.map((s) => `stage-${s.id}`)} strategy={verticalListSortingStrategy}>
          {phase.stages.map((stage) => (
            <StageCard key={stage.id} stage={stage} onOpen={onOpenStage} editable={editable} />
          ))}
        </SortableContext>

        {phase.stages.length === 0 && (
          <div className="text-center text-muted fs-8 py-4">No stages yet</div>
        )}

        {editable && (
          <button
            type="button"
            className="btn btn-sm btn-light-primary w-100 mt-1"
            onClick={() => onAddStage(phase.id)}
          >
            <Icon name="plus" className="fs-6 me-1" /> Add New Stage
          </button>
        )}
      </div>
    </div>
  );
}
