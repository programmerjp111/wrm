import { createContext, useContext, useMemo, useState } from 'react';
import { Navigate, Outlet, useParams } from 'react-router-dom';
import { phases as initialPhases, workflows } from '../../mock/workflow';

const WorkflowEditorContext = createContext(null);

let nextId = 1000;
export const genId = (prefix) => `${prefix}-new-${nextId++}`;

export function useWorkflowEditor() {
  const ctx = useContext(WorkflowEditorContext);
  if (!ctx) throw new Error('useWorkflowEditor must be used within a WorkflowEditorProvider');
  return ctx;
}

// Wraps the board + stage-detail routes for one workflow so both can read
// and mutate the same in-memory phases/stages — without this, navigating
// from the board to a stage's detail page (and back) would reset edits,
// since each page would otherwise own its own copy of the mock data.
export default function WorkflowEditorProvider() {
  const { workflowId } = useParams();
  const workflow = workflows.find((w) => w.id === workflowId);

  // structuredClone gives every workflow session its own deep copy of the
  // (deeply nested — phases > stages > options > groups > steps) mock data,
  // so edits here never leak back into the shared mock module and corrupt
  // it for the next time a workflow is opened.
  const [phases, setPhases] = useState(() => structuredClone(initialPhases));

  const editable = !!workflow && !workflow.locked;

  const value = useMemo(() => ({ workflow, phases, setPhases, editable }), [workflow, phases, editable]);

  if (!workflow) {
    return <Navigate to="/workflow" replace />;
  }

  return (
    <WorkflowEditorContext.Provider value={value}>
      <Outlet />
    </WorkflowEditorContext.Provider>
  );
}
