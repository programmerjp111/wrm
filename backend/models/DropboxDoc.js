const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const DropboxDoc = sequelize.define('DropboxDoc', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  file_slug: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
  document: { type: DataTypes.STRING(500), allowNull: true },
  template_id: { type: DataTypes.STRING, allowNull: true },
  edit_url: { type: DataTypes.TEXT, allowNull: true },
  expires_at: { type: DataTypes.DATE, allowNull: true },
  status: {
    type: DataTypes.ENUM('draft', 'active', 'not found'),
    allowNull: false,
    defaultValue: 'draft',
  },
}, {
  tableName: 'tbl_dropbox_docs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = DropboxDoc;
