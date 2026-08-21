'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_stages', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      phase_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'tbl_phases', key: 'id' },
        onDelete: 'CASCADE',
      },
      parent_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
        references: { model: 'tbl_stages', key: 'id' },
        onDelete: 'CASCADE',
      },
      name: { type: Sequelize.STRING, allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      duration: { type: Sequelize.INTEGER, allowNull: true, comment: 'Days' },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('tbl_stages');
  },
};
