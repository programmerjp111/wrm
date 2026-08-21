const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AgentType = sequelize.define('AgentType', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  type: { type: DataTypes.ENUM('divisions', 'duties'), allowNull: false },
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, defaultValue: '' },
}, {
  tableName: 'tbl_agent_types',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = AgentType;
