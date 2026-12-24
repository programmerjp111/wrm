const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TalentLogin = sequelize.define('TalentLogin', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  device_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: null,
  },
  token: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  },
  fcm_token: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: null,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  is_password_updated: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
}, {
  tableName: 'tbl_talent_logins',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = TalentLogin;
