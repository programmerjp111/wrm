const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Device = sequelize.define('Device', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
  user_type: {
    type: DataTypes.ENUM('talent', 'agent', 'admin'),
    allowNull: false,
    defaultValue: 'talent',
  },
  device_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: null,
  },
  device_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: null,
  },
  platform: {
    type: DataTypes.ENUM('ios', 'android', 'web', 'other'),
    allowNull: false,
    defaultValue: 'web',
  },
  os_version: {
    type: DataTypes.STRING(100),
    allowNull: true,
    defaultValue: null,
  },
  app_version: {
    type: DataTypes.STRING(50),
    allowNull: true,
    defaultValue: null,
  },
  fcm_token: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  },
  access_token: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  },
  ip_address: {
    type: DataTypes.STRING(64),
    allowNull: true,
    defaultValue: null,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  last_login_at: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null,
  },
}, {
  tableName: 'tbl_devices',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = Device;
