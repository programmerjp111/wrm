const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Message = sequelize.define('Message', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  sender_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  receiver_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  sender_type: { type: DataTypes.ENUM('agent', 'talent', 'admin'), allowNull: false, defaultValue: 'agent' },
  receiver_type: { type: DataTypes.ENUM('agent', 'talent', 'admin'), allowNull: false, defaultValue: 'talent' },
  text: { type: DataTypes.TEXT('long'), allowNull: true },
  attachment_url: { type: DataTypes.STRING(500), allowNull: true },
  attachment_type: { type: DataTypes.ENUM('none', 'image', 'video', 'document'), allowNull: false, defaultValue: 'none' },
  attachment_name: { type: DataTypes.STRING(255), allowNull: true },
  attachment_size: { type: DataTypes.STRING(50), allowNull: true },
  is_read: { type: DataTypes.TINYINT(1), allowNull: false, defaultValue: 0 },
}, {
  tableName: 'tbl_messages',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = Message;
