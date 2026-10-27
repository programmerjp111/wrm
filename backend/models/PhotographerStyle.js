const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PhotographerStyle = sequelize.define('PhotographerStyle', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'tbl_photographer_styles',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = PhotographerStyle;
