'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_messages', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      sender_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      receiver_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      sender_type: { type: Sequelize.ENUM('agent', 'talent', 'admin'), allowNull: false, defaultValue: 'agent' },
      receiver_type: { type: Sequelize.ENUM('agent', 'talent', 'admin'), allowNull: false, defaultValue: 'talent' },
      text: { type: Sequelize.TEXT('long'), allowNull: true },
      attachment_url: { type: Sequelize.STRING(500), allowNull: true },
      attachment_type: { type: Sequelize.ENUM('none', 'image', 'video', 'document'), allowNull: false, defaultValue: 'none' },
      attachment_name: { type: Sequelize.STRING(255), allowNull: true },
      attachment_size: { type: Sequelize.STRING(50), allowNull: true },
      is_read: { type: Sequelize.TINYINT(1), allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('tbl_messages');
  },
};
