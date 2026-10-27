const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  type: { type: DataTypes.ENUM('admin', 'agent'), allowNull: false, defaultValue: 'agent' },
  first_name: { type: DataTypes.STRING, allowNull: false },
  last_name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: true },
  password: { type: DataTypes.STRING, allowNull: true },
  profile_photo: { type: DataTypes.TEXT, allowNull: true },
  division_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  duty_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  agency_number: { type: DataTypes.STRING, allowNull: true },
  phone_number: { type: DataTypes.STRING, allowNull: true },
  instagram: { type: DataTypes.STRING, allowNull: true },
  tiktok: { type: DataTypes.STRING, allowNull: true },
  bio: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'tbl_users',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = User;
