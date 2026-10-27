'use strict';

const MODULES = [
  'dashboard', 'workflow', 'tasks', 'talent', 'agents', 'photographers',
  'documents', 'email_templates', 'messages', 'announcements', 'settings',
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkDelete('tbl_role_access', null, {});

    const now = new Date();
    const rows = MODULES.flatMap((module) => [
      {
        role: 'admin',
        module,
        can_view: true,
        can_create: true,
        can_update: true,
        can_delete: true,
        can_filter: true,
        can_status: true,
        created_at: now,
        updated_at: now,
      },
      {
        role: 'agent',
        module,
        can_view: module !== 'settings', // default false for settings
        can_create: false,
        can_update: false,
        can_delete: false,
        can_filter: true,
        can_status: false,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('tbl_role_access', rows);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('tbl_role_access', null, {});
  },
};
