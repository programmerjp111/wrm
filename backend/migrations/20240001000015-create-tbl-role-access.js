'use strict';

const MODULES = [
  'dashboard','workflow','tasks','talent','agents','photographers',
  'documents','email_templates','messages','announcements','settings',
];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_role_access', {
      id:        { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      role:      { type: Sequelize.ENUM('admin', 'agent'), allowNull: false },
      module:    { type: Sequelize.ENUM(...MODULES), allowNull: false },
      can_view:   { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      can_create: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      can_update: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      can_delete: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      can_filter: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      can_status: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.addIndex('tbl_role_access', ['role', 'module'], { unique: true });

    // seed: admin gets full access, agent gets view+filter only
    const now = new Date();
    const rows = MODULES.flatMap((module) => [
      { role: 'admin', module, can_view: true, can_create: true, can_update: true, can_delete: true, can_filter: true, can_status: true, created_at: now, updated_at: now },
      { role: 'agent', module, can_view: true, can_create: false, can_update: false, can_delete: false, can_filter: true, can_status: false, created_at: now, updated_at: now },
    ]);
    await queryInterface.bulkInsert('tbl_role_access', rows);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tbl_role_access');
  },
};
