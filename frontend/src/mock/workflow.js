export const workflows = [
  {
    id: 'wf1', name: 'New Faces development v1.5', status: 'Draft', locked: false, size: '4 phases · 32 stages',
    talent: 'not assigned yet', updated: 'Jul 24, 3:12 PM',
    note: 'Duplicated from v1.4 · edit freely until you publish',
    missing: ['p3 · Shoot tracking', 'p4 · Division placement'],
  },
  {
    id: 'wf2', name: 'New Faces development v1.4', status: 'Published', locked: true, size: '4 phases · 32 stages',
    talent: '148 talent', updated: 'Jul 12, 9:04 AM', note: 'Live — view only',
    versions: ['v1.4', 'v1.3 — Calendly links replaced in-app booking', 'v1.2 — Resource library separated'],
  },
  {
    id: 'wf3', name: 'Talent division v1.1', status: 'Published', locked: true, size: '3 phases · 14 stages',
    talent: '26 talent', updated: 'Jun 2, 10:12 AM', note: '', versions: ['v1.1', 'v1.0'],
  },
  {
    id: 'wf4', name: 'Kids & Teens v1.0', status: 'Published', locked: true, size: '4 phases · 19 stages',
    talent: '31 talent', updated: 'Apr 18, 9:00 AM', note: '', versions: ['v1.0'],
  },
  {
    id: 'wf5', name: 'Out-of-town development v1.2', status: 'Published', locked: true, size: '4 phases · 22 stages',
    talent: '18 talent', updated: 'Jun 28, 3:15 PM', note: '',
    versions: ['v1.2', 'v1.1 — Vimeo replaced in-person seminars'],
  },
  {
    id: 'wf6', name: 'Returning talent refresh v0.3', status: 'Draft', locked: false, size: '2 phases · 7 stages',
    talent: 'not assigned yet', updated: 'Jul 21, 11:40 AM', note: 'Never published', versions: [],
  },
];

export const stageTypes = {
  info: { icon: 'i', tone: 'primary', label: 'Informational' },
  ext: { icon: '↗', tone: 'success', label: 'External action' },
  up: { icon: '↑', tone: 'warning', label: 'Upload' },
  gate: { icon: '✓', tone: 'info', label: 'Approval gate' },
  agent: { icon: 'A', tone: 'muted', label: 'Agent-internal' },
  branch: { icon: 'Y', tone: 'pink', label: 'Branch selector' },
};

export const stageStatusBadge = {
  live: { tone: 'success', label: 'Live' },
  edited: { tone: 'warning', label: 'Edited in draft' },
  new: { tone: 'primary', label: 'New in draft' },
  hidden: { tone: 'muted', label: 'Hidden' },
};

export const stepActors = {
  talent: { label: 'Talent', tone: 'primary' },
<<<<<<< HEAD
  agent: { label: 'Agent', tone: 'secondary' },
=======
  agent: { label: 'Agent', tone: 'dark' },
>>>>>>> staging
  system: { label: 'System', tone: 'success' },
};

// Each step "kind" is a small content-model template, same idea as the
// original prototype's step-type library — picking a kind pre-fills a
// sensible default actor so the admin usually doesn't need to change it.
export const stepKinds = {
  view_content: { label: 'View Content', defaultActor: 'talent' },
  sign_document: { label: 'Sign Document', defaultActor: 'talent' },
  provide_access: { label: 'Provide Access', defaultActor: 'talent' },
  talent_confirmation: { label: 'Talent Confirmation', defaultActor: 'talent' },
  calendly: { label: 'Calendly', defaultActor: 'talent' },
<<<<<<< HEAD
  upload_files: { label: 'Upload Files', defaultActor: 'talent' },
=======
  vimeo: { label: 'Vimeo', defaultActor: 'talent' },
  view_resources: { label: 'View Resources', defaultActor: 'talent' },
  upload_files: { label: 'Upload Files', defaultActor: 'talent' },
  complete_quiz: { label: 'Complete Quiz', defaultActor: 'talent' },
>>>>>>> staging
  mark_attendance: { label: 'Mark Attendance', defaultActor: 'agent' },
  assign_agent: { label: 'Assign Agent', defaultActor: 'agent' },
  agent_approval: { label: 'Agent Approval', defaultActor: 'agent' },
};

export const ruleTriggers = {
  start: 'When the stage starts',
  end: 'When the stage ends',
};

let seedId = 1;
const nextSeedId = (prefix) => `${prefix}-seed${seedId++}`;

function step(kind, title, note, actor) {
  return { id: nextSeedId('step'), kind, title, note, actor: actor || stepKinds[kind].defaultActor };
}

function group(name, steps) {
  return { id: nextSeedId('grp'), name, steps };
}

function option(name, groups, resources = []) {
  return { id: nextSeedId('opt'), name, groups, resources };
}

function file(name, meta) {
  return { id: nextSeedId('res'), kind: 'file', name, meta };
}

function folder(name, count) {
  return { id: nextSeedId('res'), kind: 'folder', name, meta: `Folder · ${count} files` };
}

function rule(trigger, label, isDefault) {
  return { id: nextSeedId('rule'), trigger, label, isDefault: !!isDefault };
}

const DEFAULT_END_RULE = () => [rule('end', 'Open Stage — Next Stage', true)];

// Most stages in this prototype don't need bespoke options/steps authored —
// a single implicit "Default" option (not shown as a chip) holding one
// ungrouped step list, plus the fallback end-of-stage rule, matches the
// source app's behavior for any stage nobody has configured further yet.
function basicStage(idPrefix, steps = []) {
  return {
    options: [option('Default', [group(null, steps)])],
    rules: DEFAULT_END_RULE(),
  };
}

// Each phase/stage carries a stable id so the Kanban board (drag-and-drop)
// can track identity across reorders independently of array position.
export const phases = [
  {
    id: 'p1', name: 'Phase 1 - Onboarding', days: 90,
    stages: [
      {
        id: 'p1-s1', name: 'NDA', type: 'gate', status: 'live', meta: 'E-sign + agent approval', days: 3, owner: 'Holly Hyatt',
        options: [
          option('Adult', [
            group(null, [
              step('view_content', 'View Content', 'Title + HTML content'),
              step('sign_document', 'Sign NDA Document & Submit', 'Dropbox signing · notifies agent · stays visible after'),
            ]),
          ]),
          option('Minor', [
            group(null, [
              step('view_content', 'View Content', 'Title + HTML content'),
              step('sign_document', 'Sign NDA Document & Submit', 'Dropbox signing · guardian co-sign required'),
            ]),
          ]),
        ],
        rules: [
          rule('start', 'Send Email — NDA Ready to Start'),
          rule('end', 'Keep Open Step — Adult · Sign NDA Document & Submit'),
          rule('end', 'Keep Open Step — Minor · Sign NDA Document & Submit'),
          rule('end', 'Open Stage — Next Stage', true),
        ],
      },
      {
        id: 'p1-s2', name: 'Contract', type: 'gate', status: 'live', meta: 'E-sign + agent approval', days: 3, owner: 'Holly Hyatt',
        ...basicStage('p1-s2', [
          step('view_content', 'View Content', 'Includes commission and term summary'),
          step('sign_document', 'Sign Representation Contract', 'Guardian co-signature required under 18'),
          step('agent_approval', 'Agent Approval', 'Sends the welcome email'),
        ]),
      },
      {
        id: 'p1-s3', name: 'Booking Platform Setup', type: 'ext', status: 'live', meta: 'Portfolio Pad · agent verifies', days: 5, owner: 'Jen Lobo',
        options: [
          option('Default', [
            group(null, [
              step('view_content', 'View Content', 'Title + HTML content'),
              step('provide_access', 'Portfolio Pad Access', 'Fields the agent fills in'),
              step('talent_confirmation', 'Confirm Profile Setup', 'Talent confirmation button'),
              step('agent_approval', 'Agent approval', 'Approve / Reject'),
            ]),
          ]),
        ],
        rules: [
          rule('end', 'Keep Open Step — Portfolio Pad Access'),
          rule('end', 'Open Stage — Next Stage', true),
        ],
      },
      {
        id: 'p1-s4', name: 'Welcome Seminar', type: 'ext', status: 'live', meta: '4 assigned variants · agent verifies', days: 7, owner: 'Jen Lobo',
        options: [
          option('Welcome Seminar', [group(null, [
            step('view_content', 'View Content', 'Title + HTML content'),
            step('calendly', 'Book Your Seminar', 'Calendly booking link'),
            step('mark_attendance', 'Mark Attendance', 'Attend / Not attend'),
          ])]),
          option('K&T', [group(null, [
            step('view_content', 'View Content', 'Title + HTML content'),
            step('calendly', 'Book Your Seminar', 'Calendly booking link'),
            step('mark_attendance', 'Mark Attendance', 'Attend / Not attend'),
          ])]),
          option('Commercial/Lifestyle', [group(null, [
            step('view_content', 'View Content', 'Title + HTML content'),
            step('calendly', 'Book Your Seminar', 'Calendly booking link'),
            step('mark_attendance', 'Mark Attendance', 'Attend / Not attend'),
          ])], [
            folder('Welcome Seminar Pack', 4),
            file('Agency Expectations.pdf', 'PDF · 1.1 MB'),
            file('What to Bring.pdf', 'PDF · 480 KB'),
          ]),
          option('OOT', [group(null, [
            step('view_content', 'View Content', 'Title + HTML content'),
            step('calendly', 'Book Your Seminar (remote)', 'Vimeo + Calendly booking link'),
            step('mark_attendance', 'Mark Attendance', 'Attend / Not attend'),
          ])]),
        ],
        rules: [
          rule('start', 'Send Email — Welcome Seminar'),
          rule('start', 'Send Push Notification — Welcome Seminar'),
          rule('end', 'Open Stage — Next Stage', true),
        ],
      },
      {
        id: 'p1-s5', name: 'New Face Orientation', type: 'info', status: 'live', meta: 'Copy + resources', days: 2, owner: 'Holly Hyatt',
        ...basicStage('p1-s5', [step('view_content', 'View Content', 'Title + HTML content')]),
      },
      {
        id: 'p1-s6', name: 'Development', type: 'up', status: 'edited', meta: '3 assigned types + self-tape upload', days: 30, owner: 'Holly Hyatt',
        options: [
          option('NF, M2, D2 — in person', [
            group('Development Workshop with Holly Hyatt', [
              step('calendly', 'Book the Workshop', 'Calendly booking link'),
              step('assign_agent', 'Assign Workshop Agent', 'Names the agent for this step'),
              step('mark_attendance', 'Mark Attendance', 'Attend / Not attend'),
              step('upload_files', 'Upload Your Homework', 'File upload · agent approval · stays visible after'),
              step('agent_approval', 'Approve Workshop Completion', 'Approve / Reject'),
            ]),
          ]),
          option('Other divisions & teens 13+', [
            group('Development Workshop with Holly Hyatt', [
              step('calendly', 'Book the Workshop', 'Calendly booking link'),
              step('assign_agent', 'Assign Workshop Agent', 'Names the agent for this step'),
              step('provide_access', 'Provide Session Details', 'Fields the agent fills in'),
              step('mark_attendance', 'Mark Attendance', 'Attend / Not attend'),
              step('upload_files', 'Upload Your Homework', 'File upload · agent approval · stays visible after'),
              step('agent_approval', 'Approve Workshop Completion', 'Approve / Reject'),
            ]),
            group('Self-Tape Workshop with Benjy Dobrin', [
              step('calendly', 'Book the Workshop', 'Calendly booking link'),
              step('assign_agent', 'Assign Workshop Agent', 'Names the agent for this step'),
              step('provide_access', 'Provide Session Details', 'Fields the agent fills in'),
              step('mark_attendance', 'Mark Attendance', 'Attend / Not attend'),
              step('upload_files', 'Upload Your Self-Tape', 'File upload · agent approval · stays visible after'),
              step('agent_approval', 'Approve Self-Tape', 'Approve / Reject'),
            ]),
          ]),
          option('OOT — virtual', [
            group('Virtual Development Workshop', [
              step('calendly', 'Book the Workshop', 'Vimeo + Calendly booking link'),
              step('upload_files', 'Upload Your Homework', 'File upload · agent approval · stays visible after'),
              step('agent_approval', 'Approve Workshop Completion', 'Approve / Reject'),
            ]),
          ]),
        ],
        rules: [
          rule('start', 'Send Email — Development Ready to Start'),
          rule('start', 'Send Push Notification — Development Ready to Start'),
          rule('end', 'Close Development Stage', true),
        ],
      },
      {
        id: 'p1-s7', name: 'Testing', type: 'ext', status: 'live', meta: 'Photographer selection + booking', days: 14, owner: 'Jen Lobo',
        ...basicStage('p1-s7', [
          step('view_content', 'View Content', 'Pulled from Photographers & packages'),
          step('calendly', 'Book Your Test', 'Calendly booking link'),
        ]),
      },
      {
        id: 'p1-s8', name: 'Testing Preparation', type: 'up', status: 'live', meta: 'Homework + upload groups', days: 10, owner: 'Holly Hyatt',
        ...basicStage('p1-s8', [
          step('view_content', 'View Content', 'Title + HTML content'),
          step('upload_files', 'Upload Homework', 'File upload · agent approval · stays visible after'),
        ]),
      },
      { id: 'p1-s9', name: 'Images Pending', type: 'agent', status: 'live', meta: 'Agent-internal tracking', days: 5, owner: 'Holly Hyatt', ...basicStage('p1-s9') },
      {
        id: 'p1-s10', name: 'At-home Digitals & Videos', type: 'up', status: 'live', meta: 'Upload + agent review', days: 7, owner: 'Jen Lobo',
        ...basicStage('p1-s10', [
          step('upload_files', 'Upload Digitals & Videos', 'File upload · agent approval · stays visible after'),
          step('agent_approval', 'Agent Approval', 'Approve / Reject'),
        ]),
      },
      {
        id: 'p1-s11', name: 'Booking Orientation', type: 'info', status: 'live', meta: 'Copy + resources', days: 2, owner: 'Holly Hyatt',
        ...basicStage('p1-s11', [step('view_content', 'View Content', 'Title + HTML content')]),
      },
      {
        id: 'p1-s12', name: 'Casting Platforms', type: 'up', status: 'live', meta: 'Profile creation + verification', days: 5, owner: 'Jen Lobo',
        ...basicStage('p1-s12', [
          step('provide_access', 'Casting Networks Profile', 'Fields the agent fills in'),
          step('talent_confirmation', 'Confirm Profile Created', 'Talent confirmation button'),
        ]),
      },
      {
        id: 'p1-s13', name: 'Portfolio Book & Comp Cards', type: 'gate', status: 'live', meta: 'Payment + agent approval', days: 10, owner: 'Holly Hyatt',
        ...basicStage('p1-s13', [
          step('provide_access', 'Payment Details', 'Fields the agent fills in'),
          step('agent_approval', 'Agent Approval', 'Approve / Reject'),
        ]),
      },
    ],
  },
  {
    id: 'p2', name: 'Phase 2 - Development', days: 90,
    stages: [
      { id: 'p2-s1', name: 'Pending Phase 2', type: 'agent', status: 'live', meta: 'Agent-internal gate', days: 1, owner: 'Holly Hyatt', ...basicStage('p2-s1') },
      {
        id: 'p2-s2', name: 'Development Workshop', type: 'ext', status: 'live', meta: 'In person · attendance', days: 10, owner: 'Holly Hyatt',
        ...basicStage('p2-s2', [
          step('calendly', 'Book the Workshop', 'Calendly booking link'),
          step('mark_attendance', 'Mark Attendance', 'Attend / Not attend'),
        ]),
      },
      { id: 'p2-s3', name: 'Evaluation outcome', type: 'branch', status: 'live', meta: 'Routes by evaluation result', days: null, owner: null, noSteps: true, ...basicStage('p2-s3') },
      { id: 'p2-s4', name: 'Runway Workshop', type: 'ext', status: 'hidden', meta: 'Optional stage · off by default', days: 7, owner: 'Jen Lobo', ...basicStage('p2-s4') },
      {
        id: 'p2-s5', name: 'Agency/Photographer Digitals', type: 'ext', status: 'live', meta: 'Booking + agent review', days: 14, owner: 'Jen Lobo',
        ...basicStage('p2-s5', [step('calendly', 'Book Your Digitals', 'Calendly booking link')]),
      },
      {
        id: 'p2-s6', name: 'Photographer/At-home Digitals', type: 'up', status: 'live', meta: 'Upload + agent review', days: 7, owner: 'Holly Hyatt',
        ...basicStage('p2-s6', [step('upload_files', 'Upload Digitals', 'File upload · agent approval · stays visible after')]),
      },
      { id: 'p2-s7', name: 'Advanced Audition Workshop', type: 'ext', status: 'hidden', meta: 'Optional stage · off by default', days: 7, owner: 'Jen Lobo', ...basicStage('p2-s7') },
    ],
  },
  {
    id: 'p3', name: 'Phase 3 - Testing & Auditions', days: 90,
    stages: [
      { id: 'p3-s1', name: 'Pending Phase 3', type: 'agent', status: 'live', meta: 'Agent-internal gate', days: 1, owner: 'Holly Hyatt', ...basicStage('p3-s1') },
      {
        id: 'p3-s2', name: 'Advanced Audition Workshop', type: 'ext', status: 'live', meta: 'In person or virtual', days: 7, owner: 'Jen Lobo',
        ...basicStage('p3-s2', [step('calendly', 'Book the Audition', 'Calendly booking link')]),
      },
      {
        id: 'p3-s3', name: 'Continued Testing', type: 'ext', status: 'live', meta: 'Photographer selection', days: 14, owner: 'Holly Hyatt',
        ...basicStage('p3-s3', [step('calendly', 'Book Your Test', 'Pulled from Photographers & packages')]),
      },
      { id: 'p3-s4', name: 'OOT Continued Testing', type: 'ext', status: 'hidden', meta: 'Optional stage · off by default', days: 14, owner: 'Jen Lobo', ...basicStage('p3-s4') },
      { id: 'p3-s5', name: 'Shoot Tracking', type: 'agent', status: 'new', meta: 'Agent-internal tracking', days: 21, owner: 'Holly Hyatt', ...basicStage('p3-s5') },
      { id: 'p3-s6', name: 'Pending Phase 4', type: 'agent', status: 'live', meta: 'Agent-internal gate', days: 1, owner: 'Holly Hyatt', ...basicStage('p3-s6') },
    ],
  },
  {
    id: 'p4', name: 'Phase 4 - Evaluation', days: 90,
    stages: [
      { id: 'p4-s1', name: 'Pending Phase 4', type: 'agent', status: 'live', meta: 'Agent-internal gate', days: 1, owner: 'Holly Hyatt', ...basicStage('p4-s1') },
      {
        id: 'p4-s2', name: 'Mock Casting & Evaluation', type: 'ext', status: 'live', meta: 'In person or virtual', days: 21, owner: 'Jen Lobo',
        ...basicStage('p4-s2', [step('calendly', 'Book the Evaluation', 'Calendly booking link')]),
      },
      { id: 'p4-s3', name: 'Evaluation outcome', type: 'branch', status: 'live', meta: 'Routes by evaluation result', days: null, owner: null, noSteps: true, ...basicStage('p4-s3') },
      { id: 'p4-s4', name: 'Division Placement', type: 'agent', status: 'new', meta: 'Agent-internal decision', days: 5, owner: 'Holly Hyatt', ...basicStage('p4-s4') },
      {
        id: 'p4-s5', name: 'Development Complete', type: 'info', status: 'live', meta: 'Copy + resources', days: 2, owner: 'Holly Hyatt',
        ...basicStage('p4-s5', [step('view_content', 'View Content', 'Title + HTML content')]),
      },
      {
        id: 'p4-s6', name: 'Resource Library', type: 'info', status: 'live', meta: 'Copy + resources', days: 2, owner: 'Jen Lobo',
        ...basicStage('p4-s6', [step('view_content', 'View Content', 'Title + HTML content')]),
      },
    ],
  },
];
