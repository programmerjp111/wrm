const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Document = sequelize.define('Document', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  parent_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
  name: { type: DataTypes.STRING, allowNull: false },
  type: { type: DataTypes.ENUM('folder', 'file'), allowNull: false },
  file_path: { type: DataTypes.STRING(500), allowNull: true },
  size: { type: DataTypes.STRING, allowNull: true },
  mime_type: { type: DataTypes.STRING, allowNull: true },
  created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  option_id: { type: DataTypes.STRING(100), allowNull: true, defaultValue: null },
}, {
  tableName: 'tbl_documents',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = Document;
