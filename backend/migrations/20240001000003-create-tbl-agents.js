'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_users', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      type: { type: Sequelize.ENUM('admin', 'agent'), allowNull: false, defaultValue: 'agent' },
      first_name: { type: Sequelize.STRING, allowNull: false },
      last_name: { type: Sequelize.STRING, allowNull: false },
      profile_photo: { type: Sequelize.TEXT, allowNull: true },
      division_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
        references: { model: 'tbl_agent_types', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'SET NULL',
      },
      duty_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
        references: { model: 'tbl_agent_types', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'SET NULL',
      },
      agency_number: { type: Sequelize.STRING, allowNull: true },
      phone_number: { type: Sequelize.STRING, allowNull: true },
      instagram: { type: Sequelize.STRING, allowNull: true },
      tiktok: { type: Sequelize.STRING, allowNull: true },
      bio: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('tbl_users');
  },
};
