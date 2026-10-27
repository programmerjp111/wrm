let _nextId = 100;
export const nextId = () => String(++_nextId);

export const initialTree = [
  {
    id: '1', type: 'folder', name: 'Development Decks',
    children: [
      { id: '2', type: 'file', name: 'Welcome Seminar deck.pdf', mime: 'application/pdf', size: 204800 },
      { id: '3', type: 'file', name: 'Agency overview.pdf', mime: 'application/pdf', size: 102400 },
      {
        id: '4', type: 'folder', name: 'Season 2025',
        children: [
          { id: '5', type: 'file', name: 'Spring lookbook.pdf', mime: 'application/pdf', size: 512000 },
          { id: '6', type: 'file', name: 'Fall campaign brief.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 87040 },
        ],
      },
    ],
  },
  {
    id: '7', type: 'folder', name: 'Digitals & Self-tape Guides',
    children: [
      { id: '8', type: 'file', name: 'At-home digitals guide.pdf', mime: 'application/pdf', size: 153600 },
      { id: '9', type: 'file', name: 'Self-tape lighting tips.mp4', mime: 'video/mp4', size: 10485760 },
    ],
  },
  {
    id: '10', type: 'folder', name: 'Signed Documents',
    children: [
      { id: '11', type: 'file', name: 'Model contract — Ava Sinclair.pdf', mime: 'application/pdf', size: 307200 },
    ],
  },
  {
    id: '12', type: 'folder', name: 'Agency Policies',
    children: [
      { id: '13', type: 'file', name: 'Code of conduct.pdf', mime: 'application/pdf', size: 61440 },
      { id: '14', type: 'file', name: 'Social media policy.pdf', mime: 'application/pdf', size: 40960 },
    ],
  },
];
