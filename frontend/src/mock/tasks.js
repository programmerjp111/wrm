export const todoTabs = [
  { key: 'all', label: 'All', count: 12 },
  { key: 'approvals', label: 'Approvals', count: 5 },
  { key: 'attendance', label: 'Attendance', count: 3 },
  { key: 'uploads', label: 'Uploads', count: 3 },
  { key: 'payments', label: 'Payments', count: 1 },
];

export const tasks = [
  { icon: '✓', tone: 'primary', category: 'approvals', title: 'Approve NDA — Nina Okafor', sub: 'NDA · Sign Document', due: 'Overdue 1d', dueTone: 'danger', action: 'Approve' },
  { icon: '✓', tone: 'primary', category: 'approvals', title: 'Verify Portfolio Pad profile — Marcus Bell', sub: 'Booking platform setup', due: 'Today', dueTone: 'warning', action: 'Approve' },
  { icon: 'A', tone: 'muted', category: 'attendance', title: 'Mark attendance — Continued Development Workshop', sub: 'Phase 2 · Continued Development', due: 'Jul 30', dueTone: 'muted', action: 'Mark' },
  { icon: '↑', tone: 'warning', category: 'uploads', title: 'Review self-tape upload — Ava Sinclair', sub: 'Development · Upload', due: 'Today', dueTone: 'warning', action: 'Review' },
  { icon: '↑', tone: 'warning', category: 'uploads', title: 'Review at-home digitals — Sara Lindqvist', sub: 'At-home digitals & videos', due: 'In 2d', dueTone: 'muted', action: 'Review' },
  { icon: 'A', tone: 'muted', category: 'attendance', title: 'Complete call sheet — Camille Duarte', sub: 'Testing preparation', due: 'In 3d', dueTone: 'muted', action: 'Open' },
  { icon: 'A', tone: 'muted', category: 'payments', title: 'Mark payment — Portfolio book & comp cards', sub: 'Marcus Bell · $300 + $25 shipping', due: 'In 4d', dueTone: 'muted', action: 'Mark paid' },
  { icon: 'Y', tone: 'pink', category: 'approvals', title: 'Decide next path — Talia Reyes', sub: 'Evaluation outcome · branch', due: 'In 5d', dueTone: 'muted', action: 'Choose' },
];

export const queue = [
  { label: 'Approvals', value: 5 },
  { label: 'Attendance to mark', value: 3 },
  { label: 'Uploads to review', value: 3 },
  { label: 'Payments', value: 1 },
];

export const reminderStages = [
  'Development — self-tape upload (4)',
  'Casting platforms (3)',
  'Testing preparation homework (5)',
];

export const unreadMessages = [
  { name: 'Ava Sinclair', text: 'Should nails be nude for the shoot?' },
  { name: 'Jonah Pike', text: 'Cannot attend Thursday — can I get the recording?' },
  { name: 'Elena Marsh', text: 'Uploaded my digitals last night.' },
];
