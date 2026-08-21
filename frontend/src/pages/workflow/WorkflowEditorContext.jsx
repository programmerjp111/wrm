import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, useParams } from 'react-router-dom';

const WorkflowEditorContext = createContext(null);

let nextId = 1000;
export const genId = (prefix) => `${prefix}-new-${nextId++}`;

function normalizeStage(s) {
  const rawOptions = Array.isArray(s.options) && s.options.length > 0 ? s.options : [{ id: genId('opt'), name: 'Default' }];
  return {
    ...s,
    type: s.type ?? 'info',
    status: s.status ?? 'live',
    days: s.duration ?? s.days ?? null,
    rules: s.rules ?? [],
    options: rawOptions.map((o) => ({
      id: o.id,
      name: o.name,
      groups: o.groups ?? [{ id: genId('grp'), name: null, steps: [] }],
      resources: o.resources ?? [],
    })),
  };
}

export function useWorkflowEditor() {
  const ctx = useContext(WorkflowEditorContext);
  if (!ctx) throw new Error('useWorkflowEditor must be used within a WorkflowEditorProvider');
  return ctx;
}

export default function WorkflowEditorProvider() {
  const { workflowId } = useParams();
  const [workflow, setWorkflow] = useState(undefined);
  const [phases, setPhases] = useState([]);
  const [phasesLoading, setPhasesLoading] = useState(true);

  const loadPhases = () => {
    setPhasesLoading(true);
    return fetch(`/api/workflows/${workflowId}/phases`)
      .then((r) => r.json())
      .then((rows) =>
        Promise.all(
          rows.map((p) =>
            fetch(`/api/phases/${p.id}/stages`)
              .then((r) => r.json())
              .then((stages) => ({ ...p, stages: stages.map(normalizeStage) }))
              .catch(() => ({ ...p, stages: [] }))
          )
        )
      )
      .then(setPhases)
      .catch(console.error)
      .finally(() => setPhasesLoading(false));
  };

  useEffect(() => {
    fetch(`/api/workflows/${workflowId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setWorkflow)
      .catch(() => setWorkflow(null));
    loadPhases();
  }, [workflowId]);

  const editable = !!workflow && workflow.status !== 'published';

  const value = useMemo(
    () => ({ workflow, phases, setPhases, editable, workflowId, loadPhases, phasesLoading }),
    [workflow, phases, editable, workflowId, phasesLoading]
  );

  if (workflow === undefined) return null;
  if (workflow === null) return <Navigate to="/workflow" replace />;

  return (
    <WorkflowEditorContext.Provider value={value}>
      <Outlet />
    </WorkflowEditorContext.Provider>
  );
}
