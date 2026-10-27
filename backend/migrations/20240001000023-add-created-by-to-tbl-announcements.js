'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('tbl_announcements', 'created_by', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'tbl_users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
      after: 'scheduled_at',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('tbl_announcements', 'created_by');
  },
};
