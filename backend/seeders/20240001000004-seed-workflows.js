'use strict';

// Full workflow board seeded from Agency Admin Panel.dc.html
// Rules are stored as JSON on tbl_stages.rules in the shape the board persists:
// { id, trigger: 'start' | 'end', label, isDefault? }
let ruleSeq = 1;
function rule(trigger, label, isDefault = false) {
  return { id: `rule-seed${ruleSeq++}`, trigger, label, ...(isDefault ? { isDefault: true } : {}) };
}

const nextStageRule = () => [rule('end', 'Open Stage — Next Stage', true)];

const HOLLY = 'Holly Hyatt';
const JEN = 'Jen Lobo';

const BOARD = [
  {
    name: 'Phase 1 - Onboarding',
    descriptions: 'Signing, onboarding and the first test — everything before the talent has usable images.',
    duration: 90,
    stages: [
      {
        name: 'NDA',
        description: 'E-sign + agent approval',
        duration: 3,
        owner: HOLLY,
        options: ['Adult', 'Minor'],
        rules: [
          rule('start', 'Send Email — NDA Ready to Start'),
          rule('end', 'Keep Open Step — Adult · Sign NDA Document & Submit'),
          rule('end', 'Keep Open Step — Minor · Sign NDA Document & Submit'),
          rule('end', 'Open Stage — Next Stage', true),
        ],
      },
      {
        name: 'Contract',
        description: 'E-sign + agent approval',
        duration: 3,
        owner: HOLLY,
        options: ['Contract 18+', 'Kids & Teens', 'Minor', 'Non-MA'],
        rules: [
          rule('start', 'Send Email — Contract Ready to Sign'),
          rule('end', 'Keep Open Step — Sign Contract & Submit'),
          rule('end', 'Open Stage — Next Stage', true),
          rule('end', 'Send Email — Welcome Email'),
        ],
      },
      {
        name: 'Booking platform setup',
        description: 'Portfolio Pad · agent verifies',
        duration: 5,
        owner: JEN,
        rules: [
          rule('end', 'Keep Open Step — Portfolio Pad Access'),
          rule('end', 'Open Stage — Next Stage', true),
        ],
      },
      {
        name: 'Welcome Seminar',
        description: '3 assigned types + pre-recorded',
        duration: 14,
        owner: JEN,
        options: ['Welcome Seminar', 'K&T', 'Commercial/Lifestyle', 'OOT'],
        rules: [
          rule('start', 'Send Email — Welcome Seminar'),
          rule('start', 'Send Push Notification — Welcome Seminar'),
          rule('end', 'Open Stage — Next Stage', true),
        ],
      },
      {
        name: 'New Face Orientation',
        description: 'Vimeo · attendance marked',
        duration: 10,
        owner: HOLLY,
        rules: [
          rule('start', 'Send Email — New Face Orientation'),
          rule('start', 'Send Push Notification — New Face Orientation'),
          rule('end', 'Open Stage — Next Stage', true),
        ],
      },
      {
        name: 'Development',
        description: '3 paths · 2 workshops each',
        duration: 30,
        owner: HOLLY,
        options: ['NF, M2, D2 — in person', 'Other divisions & teens 13+', 'OOT — virtual'],
        rules: [
          rule('start', 'Send Email — Development Ready to Start'),
          rule('start', 'Send Push Notification — Development Ready to Start'),
          rule('end', 'Close Development Stage', true),
        ],
      },
      {
        name: 'Testing',
        description: 'Photographer selection · no calendar',
        duration: 21,
        owner: JEN,
        rules: nextStageRule(),
      },
      {
        name: 'Testing preparation',
        description: '4 upload groups · private marks',
        duration: 14,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Images pending',
        description: 'Sub-stage of Testing',
        duration: 5,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'At-home digitals & videos',
        description: 'WeTransfer · approve / decline',
        duration: 7,
        owner: JEN,
        rules: nextStageRule(),
      },
      {
        name: 'Booking orientation',
        description: 'Two entry conditions',
        duration: 2,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Casting platforms',
        description: '2 required · 1 optional',
        duration: 10,
        owner: JEN,
        rules: nextStageRule(),
      },
      {
        name: 'Portfolio book & comp cards',
        description: 'Order · pay · pick up or ship',
        duration: 14,
        owner: HOLLY,
        rules: nextStageRule(),
      },
    ],
  },
  {
    name: 'Phase 2 - Continued development',
    descriptions: 'Workshops and digitals — building craft and refreshing materials.',
    duration: 90,
    stages: [
      {
        name: 'Pending Phase 2',
        description: 'Agent triggers the move',
        duration: 1,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Continued Development Workshop',
        description: 'Calendly · models',
        duration: 21,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Evaluation outcome',
        description: '4 agent-chosen paths',
        duration: null,
        owner: null,
        rules: nextStageRule(),
      },
      {
        name: 'Runway Workshop',
        description: 'Height criteria · Calendly',
        duration: 7,
        owner: JEN,
        rules: nextStageRule(),
      },
      {
        name: 'Agency / photographer digitals',
        description: 'Two booking options',
        duration: 14,
        owner: JEN,
        rules: nextStageRule(),
      },
      {
        name: 'Photographer / at-home digitals',
        description: 'Opt-in + upload',
        duration: 7,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Advanced Audition Workshop',
        description: 'Talent type · Phase 2 path',
        duration: 7,
        owner: JEN,
        rules: nextStageRule(),
      },
    ],
  },
  {
    name: 'Phase 3 - Testing & auditions',
    descriptions: 'Continued testing and audition work while shoots are tracked.',
    duration: 90,
    stages: [
      {
        name: 'Pending Phase 3',
        description: 'Talent-only profiles skip',
        duration: 1,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Advanced Audition Workshop',
        description: 'In person or virtual',
        duration: 7,
        owner: JEN,
        options: ['In person', 'Virtual'],
        rules: nextStageRule(),
      },
      {
        name: 'Continued testing',
        description: 'New photographer list',
        duration: 30,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'OOT continued testing',
        description: 'Agent-led · no list',
        duration: 14,
        owner: JEN,
        rules: nextStageRule(),
      },
      {
        name: 'Shoot tracking',
        description: '3 dates + 1 flag',
        duration: 21,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Pending Phase 4',
        description: 'Waits on portfolio add',
        duration: 1,
        owner: HOLLY,
        rules: nextStageRule(),
      },
    ],
  },
  {
    name: 'Phase 4 - Evaluation',
    descriptions: 'Mock casting, evaluation and division placement.',
    duration: 90,
    stages: [
      {
        name: 'Pending Phase 4',
        description: 'Agent triggers the move',
        duration: 1,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Mock casting & evaluation',
        description: 'In person or virtual',
        duration: 21,
        owner: JEN,
        options: ['In person', 'Virtual'],
        rules: nextStageRule(),
      },
      {
        name: 'Evaluation outcome',
        description: 'Approve or repeat',
        duration: null,
        owner: null,
        rules: nextStageRule(),
      },
      {
        name: 'Division placement',
        description: 'Board assignment',
        duration: 5,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Development complete',
        description: 'Confetti + final email',
        duration: 2,
        owner: HOLLY,
        rules: nextStageRule(),
      },
      {
        name: 'Resource library',
        description: 'Only section left open',
        duration: 2,
        owner: JEN,
        rules: nextStageRule(),
      },
    ],
  },
];

const WORKFLOWS = [
  {
    name: 'New Faces development v1.5',
    status: 'default',
    description: 'Duplicated from v1.4 · edit freely until you publish',
    shape: null,
  },
  {
    name: 'New Faces development v1.4',
    status: 'published',
    description: 'Live — the version 148 talent are currently running on',
    shape: null,
  },
  {
    name: 'Talent division v1.1',
    status: 'published',
    description: 'Live — 26 talent',
    shape: [6, 4, 4],
  },
  {
    name: 'Kids & Teens v1.0',
    status: 'published',
    description: 'Live — 31 talent',
    shape: [7, 5, 4, 3],
  },
  {
    name: 'Out-of-town development v1.2',
    status: 'published',
    description: 'Live — 18 talent · virtual seminars and workshops',
    shape: [8, 6, 5, 3],
  },
  {
    name: 'Returning talent refresh v0.3',
    status: 'default',
    description: 'Never published',
    shape: [4, 3],
  },
];

function boardFor(shape) {
  if (!shape) return BOARD;
  return BOARD
    .slice(0, shape.length)
    .map((phase, i) => ({ ...phase, stages: phase.stages.slice(0, shape[i]) }))
    .filter((phase) => phase.stages.length);
}

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const { sequelize } = queryInterface;

    await queryInterface.bulkDelete('tbl_steps', null, {});
    await queryInterface.bulkDelete('tbl_stages', null, {});
    await queryInterface.bulkDelete('tbl_phases', null, {});
    await queryInterface.bulkDelete('tbl_workflows', null, {});

    const [users] = await sequelize.query('SELECT id, first_name, last_name, type FROM tbl_users');
    const usersByName = new Map(users.map((u) => [`${u.first_name} ${u.last_name}`.toLowerCase(), u.id]));
    const agentPool = users.filter((u) => u.type === 'agent');
    const fallbackOwners = new Map();

    const resolveOwner = (owner) => {
      if (!owner) return null;
      const key = owner.toLowerCase();
      if (usersByName.has(key)) return usersByName.get(key);
      if (!agentPool.length) return null;
      if (!fallbackOwners.has(key)) {
        fallbackOwners.set(key, agentPool[fallbackOwners.size % agentPool.length].id);
      }
      return fallbackOwners.get(key);
    };

    await queryInterface.bulkInsert('tbl_workflows', WORKFLOWS.map((w) => ({
      name: w.name,
      description: w.description,
      status: w.status,
      created_at: now,
      updated_at: now,
    })));

    const [workflowRows] = await sequelize.query('SELECT id, name FROM tbl_workflows');
    const workflowIdByName = new Map(workflowRows.map((r) => [r.name, r.id]));

    const boards = WORKFLOWS.map((w) => ({ workflowId: workflowIdByName.get(w.name), phases: boardFor(w.shape) }));

    await queryInterface.bulkInsert('tbl_phases', boards.flatMap(({ workflowId, phases }) =>
      phases.map((p, i) => ({
        workflow_id: workflowId,
        name: p.name,
        descriptions: p.descriptions,
        duration: p.duration,
        sort_order: i + 1,
        created_at: now,
        updated_at: now,
      }))
    ));

    const [phaseRows] = await sequelize.query('SELECT id, workflow_id, name FROM tbl_phases');
    const phaseIdByKey = new Map(phaseRows.map((r) => [`${r.workflow_id}|${r.name}`, r.id]));

    await queryInterface.bulkInsert('tbl_stages', boards.flatMap(({ workflowId, phases }) =>
      phases.flatMap((p) => {
        const phaseId = phaseIdByKey.get(`${workflowId}|${p.name}`);
        return p.stages.map((s, i) => ({
          phase_id: phaseId,
          parent_id: null,
          name: s.name,
          description: s.description,
          agent_id: resolveOwner(s.owner),
          duration: s.duration,
          rules: s.rules?.length ? JSON.stringify(s.rules) : null,
          sort_order: i + 1,
          created_at: now,
          updated_at: now,
        }));
      })
    ));

    const [stageRows] = await sequelize.query('SELECT id, phase_id, name FROM tbl_stages WHERE parent_id IS NULL');
    const stageIdByKey = new Map(stageRows.map((r) => [`${r.phase_id}|${r.name}`, r.id]));

    const optionRows = boards.flatMap(({ workflowId, phases }) =>
      phases.flatMap((p) => {
        const phaseId = phaseIdByKey.get(`${workflowId}|${p.name}`);
        return p.stages.flatMap((s) => (s.options ?? []).map((name, idx) => ({
          phase_id: phaseId,
          parent_id: stageIdByKey.get(`${phaseId}|${s.name}`),
          name,
          description: null,
          agent_id: null,
          duration: null,
          rules: null,
          sort_order: idx + 1,
          created_at: now,
          updated_at: now,
        })));
      })
    );

    if (optionRows.length) await queryInterface.bulkInsert('tbl_stages', optionRows);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('tbl_steps', null, {});
    await queryInterface.bulkDelete('tbl_stages', null, {});
    await queryInterface.bulkDelete('tbl_phases', null, {});
    await queryInterface.bulkDelete('tbl_workflows', null, {});
  },
};
