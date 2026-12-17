'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_devices', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
      },
      user_type: {
        type: Sequelize.ENUM('talent', 'agent', 'admin'),
        allowNull: false,
        defaultValue: 'talent',
      },
      device_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      device_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      platform: {
        type: Sequelize.ENUM('ios', 'android', 'web', 'other'),
        allowNull: false,
        defaultValue: 'web',
      },
      os_version: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: null,
      },
      app_version: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      fcm_token: {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      access_token: {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      ip_address: {
        type: Sequelize.STRING(64),
        allowNull: true,
        defaultValue: null,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      last_login_at: {
        type: Sequelize.DATE,
        allowNull: true,
        defaultValue: null,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('tbl_devices', ['user_id', 'user_type'], { name: 'idx_devices_user' });
    await queryInterface.addIndex('tbl_devices', ['device_id'], { name: 'idx_devices_device_id' });
    await queryInterface.addIndex('tbl_devices', ['is_active'], { name: 'idx_devices_active' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tbl_devices');
  },
};
