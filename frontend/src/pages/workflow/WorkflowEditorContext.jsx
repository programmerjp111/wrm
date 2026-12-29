import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, useParams } from 'react-router-dom';

const WorkflowEditorContext = createContext(null);

let nextId = 1000;
export const genId = (prefix) => `${prefix}-new-${nextId++}`;

function formatStepsToGroups(stepsList = []) {
  if (!stepsList || stepsList.length === 0) {
    return [{ id: genId('grp'), name: null, steps: [] }];
  }
  const map = new Map();
  stepsList.forEach((st, idx) => {
    const groupName = st.group_name || null;
    const key = groupName || '__DEFAULT__';
    if (!map.has(key)) {
      map.set(key, { id: `grp-${key}-${idx}`, name: groupName, steps: [] });
    }
    const outcomes = typeof st.outcomes === 'string' ? JSON.parse(st.outcomes) : (st.outcomes || []);
    const conditions = typeof st.conditions === 'string' ? JSON.parse(st.conditions) : (st.conditions || []);
    const settings = typeof st.settings === 'string' ? JSON.parse(st.settings) : (st.settings || {});

    map.get(key).steps.push({
      id: st.id,
      kind: st.type || st.kind,
      type: st.type || st.kind,
      actor: st.actor,
      title: st.title,
      note: st.content || st.note || '',
      htmlContent: st.content || st.note || '',
      outcomes,
      conditions,
      ...settings,
      settings,
      sort_order: st.sort_order ?? idx,
      group_name: groupName,
    });
  });
  const groupsArray = Array.from(map.values());
  groupsArray.sort((a, b) => {
    if (a.name === null && b.name !== null) return -1;
    if (a.name !== null && b.name === null) return 1;
    return 0;
  });
  return groupsArray;
}

function normalizeStage(s) {
  const hasOptions = Array.isArray(s.options) && s.options.length > 0;
  const rawOptions = hasOptions ? s.options : [{ id: s.id, name: 'Default', steps: s.steps || [] }];
  return {
    ...s,
    type: s.type ?? 'info',
    status: s.status ?? 'live',
    days: s.duration ?? s.days ?? null,
    rules: s.rules ?? [],
    options: rawOptions.map((o) => {
      const candidateSteps = hasOptions ? [...(s.steps || []), ...(o.steps || [])] : (o.steps || []);
      const seenIds = new Set();
      const optionSteps = candidateSteps.filter((st) => {
        if (seenIds.has(st.id)) return false;
        seenIds.add(st.id);
        if (st.option_id) return Number(st.option_id) === Number(o.id);
        return Number(st.stage_id) === Number(o.id) || Number(st.stage_id) === Number(s.id);
      });
      return {
        id: o.id,
        name: o.name,
        groups: o.groups ?? formatStepsToGroups(optionSteps),
        resources: o.resources ?? [],
      };
    }),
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
    () => ({ workflow, setWorkflow, phases, setPhases, editable, workflowId, loadPhases, phasesLoading }),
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
