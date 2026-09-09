const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

const Announcement = sequelize.define('Announcement', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  target_scope: { type: DataTypes.STRING, allowNull: false, defaultValue: 'both' },
  target_audience: { type: DataTypes.TEXT, allowNull: true },
  description: { type: DataTypes.TEXT, allowNull: true },
  status: {
    type: DataTypes.ENUM('Draft', 'Scheduled', 'Sent'),
    allowNull: false,
    defaultValue: 'Draft',
  },
  scheduled_at: { type: DataTypes.DATE, allowNull: true },
  created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
}, {
  tableName: 'tbl_announcements',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

Announcement.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

module.exports = Announcement;
