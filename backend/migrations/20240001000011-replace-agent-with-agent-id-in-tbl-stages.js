'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.removeColumn('tbl_stages', 'agent');
    await queryInterface.addColumn('tbl_stages', 'agent_id', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      after: 'description',
      references: { model: 'tbl_users', key: 'id' },
      onDelete: 'SET NULL',
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('tbl_stages', 'agent_id');
    await queryInterface.addColumn('tbl_stages', 'agent', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },
};
