export const dashStats = [
  { label: 'Needs your action', value: 9, delta: '3 overdue', tone: 'danger' },
  { label: 'Active talent', value: 48, delta: '+2', tone: 'success' },
  { label: 'Waiting on talent', value: 14, delta: '5 stalled', tone: 'warning' },
  { label: 'Completed this week', value: 42, delta: '+18%', tone: 'success' },
];

export const needsYou = [
  { name: 'Ava Sinclair', initials: 'AS', title: 'Approve Workshop Completion', sub: 'Development Workshop', type: 'Approval', age: 'Overdue 2d', tone: 'danger', action: 'Review' },
  { name: 'Nina Okafor', initials: 'NO', title: 'Approve signed NDA', sub: 'NDA', type: 'Approval', age: 'Overdue 1d', tone: 'danger', action: 'Approve' },
  { name: 'Marcus Bell', initials: 'MB', title: 'Approve Portfolio Pad setup', sub: 'Booking platform setup', type: 'Approval', age: 'Overdue 1d', tone: 'danger', action: 'Approve' },
  { name: 'Talia Reyes', initials: 'TR', title: 'Mark Seminar Attendance', sub: 'Welcome Seminar', type: 'Attendance', age: 'Today', tone: 'warning', action: 'Mark' },
  { name: 'Camille Duarte', initials: 'CD', title: 'Assign agent for the shoot', sub: 'Testing preparation', type: 'Assign', age: 'Today', tone: 'warning', action: 'Assign' },
  { name: 'Elena Marsh', initials: 'EM', title: 'Review at-home digitals', sub: 'At-home digitals & videos', type: 'Review', age: 'In 2d', tone: 'muted', action: 'Review' },
];

export const stalled = [
  { name: 'Sara Lindqvist', division: 'New Faces', blocker: 'Self-Tape Workshop — upload self-tape', days: 21, tone: 'danger' },
  { name: 'Jonah Pike', division: 'Commercial', blocker: 'Advanced Audition Workshop — book session', days: 16, tone: 'danger' },
  { name: 'Ava Sinclair', division: 'New Faces', blocker: 'Self-Tape Workshop — upload self-tape', days: 11, tone: 'warning' },
  { name: 'Marcus Bell', division: 'Commercial', blocker: 'Casting platforms — create profiles', days: 9, tone: 'warning' },
  { name: 'Rae Whitman', division: 'Lifestyle', blocker: 'Portfolio book — payment', days: 8, tone: 'warning' },
];

export const schedule = [
  { time: '10:00', title: 'Welcome Seminar — in person', sub: '6 new faces registered' },
  { time: '12:30', title: 'Development Workshop with Holly Hyatt', sub: '4 models · studio 2' },
  { time: '14:00', title: 'Editorial test — Camille Duarte', sub: 'Jen Lobo · confirm call sheet' },
  { time: '16:30', title: 'Mock casting prep — Elena Marsh', sub: 'Evaluation Friday' },
];

export const weekChart = [
  { day: 'Mon', value: 5 }, { day: 'Tue', value: 8 }, { day: 'Wed', value: 6 },
  { day: 'Thu', value: 9 }, { day: 'Fri', value: 7 }, { day: 'Sat', value: 4 }, { day: 'Sun', value: 3 },
];
export const weekCaption = { total: '42 steps completed', delta: '+18%' };

export const recentActivity = [
  { text: 'Ava Sinclair completed Self-Tape Workshop attendance', time: '38 minutes ago' },
  { text: 'Nina Okafor submitted NDA for approval', time: '1 hour ago' },
  { text: 'Marcus Bell marked Portfolio Pad account completed', time: '2 hours ago' },
  { text: 'Camille Duarte moved to Testing preparation', time: '3 hours ago' },
  { text: 'Talia Reyes registered for Welcome Seminar', time: '5 hours ago' },
];
