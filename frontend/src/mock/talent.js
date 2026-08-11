export const roster = [
  { id: 't1', name: 'Ava Sinclair', type: 'Model', division: 'New Faces', stage: 'Phase 1 · Testing preparation', agent: 'Holly Hyatt', updated: '2h ago' },
  { id: 't2', name: 'Marcus Bell', type: 'Both', division: 'Commercial', stage: 'Phase 1 · Casting platforms', agent: 'Holly Hyatt', updated: 'Yesterday' },
  { id: 't3', name: 'Nina Okafor', type: 'Model', division: 'New Faces', stage: 'Phase 1 · Welcome Seminar', agent: 'Jen Lobo', updated: 'Yesterday' },
  { id: 't4', name: 'Talia Reyes', type: 'Model', division: 'M2', stage: 'Phase 2 · Continued Development', agent: 'Holly Hyatt', updated: '3d ago' },
  { id: 't5', name: 'Jonah Pike', type: 'Talent', division: 'Commercial', stage: 'Phase 2 · Advanced Audition', agent: 'Jen Lobo', updated: '3d ago' },
  { id: 't6', name: 'Camille Duarte', type: 'Model', division: 'D2', stage: 'Phase 3 · Continued testing', agent: 'Holly Hyatt', updated: '5d ago' },
  { id: 't7', name: 'Sara Lindqvist', type: 'Model', division: 'New Faces', stage: 'Phase 3 · OOT continued testing', agent: 'Jen Lobo', updated: '6d ago' },
  { id: 't8', name: 'Elena Marsh', type: 'Model', division: 'M2', stage: 'Phase 4 · Mock casting', agent: 'Holly Hyatt', updated: '1w ago' },
];

export const talentTypes = ['All types', 'Model', 'Talent', 'Both'];
export const talentPhases = ['All phases', 'Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'Pending next phase'];

export const talentDetail = {
  signed: 'Signed Mar 4, 2026 · day 112',
  workflow: 'New Faces development',
  personalDetails: [
    ['Full name', 'Ava Sinclair'], ['Preferred name', 'Ava'], ['Date of birth', '14 Aug 2007'],
    ['Email', 'ava.sinclair@email.com'], ['Phone', '(303) 555 0148'], ['Guardian', 'Not required — 18+'],
    ['Address', '1420 Pearl St, Denver CO'], ['Instagram', '@avasinclair'], ['Emergency contact', 'Dana Sinclair · (303) 555 0192'],
  ],
  measurements: [
    ['Height', "5'10\""], ['Bust', '32"'], ['Waist', '24"'], ['Hips', '35"'],
    ['Shoe', 'US 9'], ['Dress', 'US 2'], ['Hair', 'Dark brown'], ['Eyes', 'Green'],
  ],
  agency: {
    type: 'Model', division: 'New Faces', location: 'In town', assignedAgent: 'Holly Hyatt',
    workflow: 'New Faces development · v1.4',
  },
  progress: {
    stagesCompleted: '7 of 32', currentlyOpen: '2 stages', daysInWorkflow: '112', waitingOnTalent: '6 days',
  },
};

export const journey = [
  { name: 'NDA', status: 'Completed', when: 'Mar 6', steps: [] },
  { name: 'Contract', status: 'Completed', when: 'Mar 9', steps: [] },
  { name: 'Booking Platform Setup', status: 'Completed', when: 'Mar 14', steps: [] },
  { name: 'Welcome Seminar', status: 'Completed', when: 'Mar 24', steps: [] },
  { name: 'New Face Orientation', status: 'Completed', when: 'Apr 2', steps: [] },
  {
    name: 'Development', status: 'In progress', when: 'current', steps: [
      { label: '1 of 2 workshops complete' },
      { label: 'Self-tape upload waiting on talent — 6 days' },
    ],
  },
  {
    name: 'Testing', status: 'In progress', when: 'current', steps: [
      { label: 'Opened Apr 27, runs alongside Development' },
      { label: '"Confirm the Shoot" waiting on agent' },
    ],
  },
  { name: 'Testing preparation', status: 'Locked', when: 'Not started', steps: [] },
];

export const reminderHistory = [
  { title: 'Reminder — Self-Tape Workshop upload', when: 'Jul 28, 9:00 AM', by: 'Holly Hyatt · email' },
  { title: 'Reminder — Welcome Seminar registration', when: 'Jul 18, 10:15 AM', by: 'Holly Hyatt · push' },
  { title: 'Reminder — NDA sign', when: 'Mar 5, 2026, 8:40 AM', by: 'Holly Hyatt · email' },
];

export const talentFiles = [
  { name: 'NDA — Ava Sinclair (signed).pdf', type: 'PDF', fromStep: 'NDA · Sign Document', uploaded: 'Mar 6, 2026', status: 'Approved' },
  { name: 'Representation contract (signed).pdf', type: 'PDF', fromStep: 'Contract · Sign Document', uploaded: 'Mar 9, 2026', status: 'Approved' },
  { name: 'Welcome Seminar attendance.pdf', type: 'PDF', fromStep: 'Welcome Seminar', uploaded: 'Mar 24, 2026', status: 'Approved' },
  { name: 'Self-tape — commercial read.mp4', type: 'Video', fromStep: 'Self-Tape Workshop · Upload', uploaded: 'Not uploaded', status: 'Waiting' },
  { name: 'Testing digitals — set 1.zip', type: 'Video', fromStep: 'Testing · Upload', uploaded: 'Apr 30, 2026', status: 'In review' },
  { name: 'Portfolio Pad export.pdf', type: 'PDF', fromStep: 'Booking platform setup', uploaded: 'Mar 14, 2026', status: 'Issued' },
  { name: 'At-home digitals — batch 2.zip', type: 'Image', fromStep: 'At-home digitals & videos', uploaded: 'May 3, 2026', status: 'In review' },
  { name: 'Guardian consent form.pdf', type: 'PDF', fromStep: 'Contract', uploaded: 'n/a', status: 'Waiting' },
];

export const talentNotes = [
  { author: 'Holly Hyatt', tag: 'Development', pinned: true, when: 'Jul 28', body: 'Self-tape is the only thing holding Development open. Called and left a voicemail — will follow up Friday before escalating to her mother.' },
  { author: 'Holly Hyatt', tag: 'Testing', pinned: false, when: 'Apr 27', body: 'Confirmed shoot date with Jen Lobo, waiting on call sheet sign-off.' },
  { author: 'Jen Lobo', tag: 'General', pinned: false, when: 'Mar 24', body: 'Great energy at the Welcome Seminar, flagged for runway consideration in Phase 2.' },
  { author: 'Holly Hyatt', tag: 'Behaviour', pinned: false, when: 'Mar 10', body: 'Very responsive parent/guardian contact on file even though she is 18 — kept for reference.' },
];

export const talentActivity = [
  { text: 'Note added by Holly Hyatt', time: '2 hours ago' },
  { text: 'Reminder sent — Self-Tape Workshop', time: 'Jul 28, 9:00 AM' },
  { text: 'Testing digitals uploaded', time: 'Apr 30, 2026' },
  { text: 'Moved into Development', time: 'Apr 2, 2026' },
  { text: 'Welcome Seminar attendance marked', time: 'Mar 24, 2026' },
];

export const newTalentDivisions = ['New Faces', 'M2', 'D2', 'Lifestyle', 'Kids & Teens', 'Commercial'];
export const newTalentAgents = ['Holly Hyatt', 'Jen Lobo'];
export const newTalentWorkflows = [
  'New Faces development · v1.4', 'Talent division · v1.1', 'Kids & Teens · v1.0',
  'Out-of-town development · v1.2', 'Draft v1.5 — test only',
];
export const optionalStages = [
  { label: 'Runway Workshop', on: false },
  { label: 'Advanced Audition Workshop', on: false },
  { label: 'OOT continued testing', on: false },
  { label: 'Mock casting & evaluation', on: true },
];
