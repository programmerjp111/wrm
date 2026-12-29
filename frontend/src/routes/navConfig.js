export function pathToModuleKey(to) {
  return to.replace(/^\//, '').replace(/-/g, '_');
}

export const navGroups = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: 'element-11' },
      { to: '/workflow', label: 'Workflow', icon: 'route' },
      { to: '/talents-journey', label: 'Talents Journey', icon: 'abstract-26' },
      { to: '/workflow-approvals', label: 'Workflow Approvals', icon: 'shield-tick' },
      { to: '/tasks', label: 'Tasks', icon: 'check-square' },
    ],
  },
  {
    label: 'People',
    items: [
      { to: '/talent', label: 'Talents', icon: 'profile-circle' },
      { to: '/agents', label: 'Agents', icon: 'briefcase', adminOnly: true },
      { to: '/photographers', label: 'Photographers', icon: 'picture' },
    ],
  },
  {
    label: 'Resources',
    items: [
      { to: '/documents', label: 'Documents', icon: 'document' },
      { to: '/email-templates', label: 'Email Templates', icon: 'sms' },
    ],
  },
  { 
    label: 'Communication',
    items: [
      { to: '/messages', label: 'Message', icon: 'message-text-2' },
      { to: '/announcements', label: 'Announcement', icon: 'speaker' },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/settings', label: 'Settings', icon: 'setting-2' },
    ],
  },
];

export const pageTitles = {
  '/dashboard': 'Dashboard',
  '/workflow': 'Workflow',
  '/talents-journey': 'Talents Journey',
  '/workflow-approvals': 'Workflow Approvals',
  '/tasks': 'Tasks',
  '/talent': 'Talents',
  '/agents': 'Agents',
  '/photographers': 'Photographers',
  '/documents': 'Documents',
  '/email-templates': 'Email Templates',
  '/messages': 'Message',
  '/announcements': 'Announcement',
  '/settings': 'Settings',
  '/profile': 'My Profile',
};
