export const threads = [
<<<<<<< HEAD
  { id: 'm1', name: 'Ava Sinclair', preview: 'Should nails be nude for the shoot?', when: '9:41 AM', unread: true },
  { id: 'm2', name: 'Jonah Pike', preview: 'Cannot attend Thursday — can I get the recording?', when: 'Yesterday', unread: true },
  { id: 'm3', name: 'Elena Marsh', preview: 'Uploaded my digitals last night.', when: 'Yesterday', unread: true },
  { id: 'm4', name: 'Marcus Bell', preview: 'Thanks — got the Portfolio Pad login working.', when: 'Mon', unread: false },
  { id: 'm5', name: 'Talia Reyes', preview: 'See you at the workshop.', when: 'Jul 24', unread: false },
];

export const conversation = [
  { from: 'them', text: 'Hi! Quick question about tomorrow’s shoot.', time: '9:38 AM' },
  { from: 'them', text: 'Should nails be nude for the shoot?', time: '9:41 AM' },
  { from: 'me', text: 'Yes please — neutral/nude, no polish with shine.', time: '9:52 AM' },
  { from: 'them', text: 'Perfect, thank you!', time: '9:53 AM' },
];
=======
  { id: 'm1', name: 'Holly Hyatt', preview: 'Updated the workflow steps for new talent applications.', when: '10:15 AM', unread: true, isAgent: true, role: 'Agent', duty: 'Development agent' },
  { id: 'm2', name: 'Ava Sinclair', preview: 'Should nails be nude for the shoot?', when: '9:41 AM', unread: true, isAgent: false, role: 'Talent' },
  { id: 'm3', name: 'Jen Lobo', preview: 'Please review the latest contract draft for M2 division.', when: '11:30 AM', unread: false, isAgent: true, role: 'Agent', duty: 'Booker' },
  { id: 'm4', name: 'Jonah Pike', preview: 'Cannot attend Thursday — can I get the recording?', when: 'Yesterday', unread: true, isAgent: false, role: 'Talent' },
  { id: 'm5', name: 'Benjy Dobrin', preview: 'Scheduling interview with new talent for Friday.', when: 'Yesterday', unread: false, isAgent: true, role: 'Agent', duty: 'Development agent' },
  { id: 'm6', name: 'Elena Marsh', preview: 'Uploaded my digitals last night.', when: 'Yesterday', unread: true, isAgent: false, role: 'Talent' },
  { id: 'm7', name: 'Marta Reyes', preview: 'Kids & Teens casting calls updated for this weekend.', when: 'Mon', unread: false, isAgent: true, role: 'Agent', duty: 'Booker' },
  { id: 'm8', name: 'Marcus Bell', preview: 'Thanks — got the Portfolio Pad login working.', when: 'Mon', unread: false, isAgent: false, role: 'Talent' },
  { id: 'm9', name: 'Owen Pratt', preview: 'Scouted 3 new potential candidates in Miami.', when: 'Jul 28', unread: false, isAgent: true, role: 'Agent', duty: 'Scout' },
  { id: 'm10', name: 'Talia Reyes', preview: 'See you at the workshop.', when: 'Jul 24', unread: false, isAgent: false, role: 'Talent' },
];

export const conversationsByThread = {
  m1: [
    { from: 'them', text: 'Hello! I updated the workflow steps for new talent applications.', time: '10:10 AM' },
    { from: 'them', text: 'Let me know if you need any adjustments to the stage assignments.', time: '10:15 AM' },
  ],
  m2: [
    { from: 'them', text: 'Hi! Quick question about tomorrow’s shoot.', time: '9:38 AM' },
    { from: 'them', text: 'Should nails be nude for the shoot?', time: '9:41 AM' },
    { from: 'me', text: 'Yes please — neutral/nude, no polish with shine.', time: '9:52 AM' },
    { from: 'them', text: 'Perfect, thank you!', time: '9:53 AM' },
  ],
  m3: [
    { from: 'them', text: 'Please review the latest contract draft for M2 division when you get a chance.', time: '11:30 AM' },
  ],
  m4: [
    { from: 'them', text: 'Cannot attend Thursday — can I get the recording?', time: 'Yesterday' },
  ],
  m5: [
    { from: 'them', text: 'Scheduling interview with new talent for Friday afternoon.', time: 'Yesterday' },
  ],
  m6: [
    { from: 'them', text: 'Uploaded my digitals last night. Let me know if you need high res versions.', time: 'Yesterday' },
  ],
  m7: [
    { from: 'them', text: 'Kids & Teens casting calls updated for this weekend.', time: 'Mon' },
  ],
  m8: [
    { from: 'them', text: 'Thanks — got the Portfolio Pad login working.', time: 'Mon' },
  ],
  m9: [
    { from: 'them', text: 'Scouted 3 new potential candidates in Miami. Sending photos over email.', time: 'Jul 28' },
  ],
  m10: [
    { from: 'them', text: 'See you at the workshop.', time: 'Jul 24' },
  ],
};

export const conversation = conversationsByThread.m2;

>>>>>>> staging
