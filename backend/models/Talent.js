const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Workflow = require('./Workflow');
const Phase = require('./Phase');
const Stage = require('./Stage');

const Talent = sequelize.define('Talent', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  // Identity & Contact
  full_name: { type: DataTypes.STRING(255), allowNull: false },
  preferred_name: { type: DataTypes.STRING(150), allowNull: true },
  email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
  password: { type: DataTypes.STRING(255), allowNull: true },
  phone: { type: DataTypes.STRING(50), allowNull: true },
  dob: { type: DataTypes.DATEONLY, allowNull: true },
  profile_photo: { type: DataTypes.TEXT, allowNull: true },
  address: { type: DataTypes.TEXT, allowNull: true },
  instagram: { type: DataTypes.STRING(150), allowNull: true },
  tiktok: { type: DataTypes.STRING(150), allowNull: true },
  // Guardian & Emergency Contact
  guardian_name: { type: DataTypes.STRING(255), allowNull: true },
  guardian_email: { type: DataTypes.STRING(255), allowNull: true },
  guardian_phone: { type: DataTypes.STRING(50), allowNull: true },
  emergency_contact_name: { type: DataTypes.STRING(255), allowNull: true },
  emergency_contact_phone: { type: DataTypes.STRING(50), allowNull: true },
  // Agency & Workflow Assignment
  type: { type: DataTypes.ENUM('Model', 'Talent', 'Both'), allowNull: false, defaultValue: 'Model' },
  division: { type: DataTypes.STRING(100), allowNull: true },
  location: { type: DataTypes.ENUM('In town', 'Out of town'), allowNull: false, defaultValue: 'In town' },
  agent_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  workflow_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  current_phase_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  current_stage_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  optional_stages: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('optional_stages');
      if (!val) return [];
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
  assigned_options: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('assigned_options');
      if (!val) return {};
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
  signed_at: { type: DataTypes.DATEONLY, allowNull: true },
  status: {
    type: DataTypes.ENUM('invited', 'active', 'pending_phase', 'completed', 'inactive'),
    allowNull: false,
    defaultValue: 'invited',
  },
  // Measurements
  height: { type: DataTypes.STRING(50), allowNull: true },
  bust: { type: DataTypes.STRING(50), allowNull: true },
  waist: { type: DataTypes.STRING(50), allowNull: true },
  hips: { type: DataTypes.STRING(50), allowNull: true },
  shoe: { type: DataTypes.STRING(50), allowNull: true },
  dress: { type: DataTypes.STRING(50), allowNull: true },
  hair: { type: DataTypes.STRING(100), allowNull: true },
  eyes: { type: DataTypes.STRING(100), allowNull: true },
}, {
  tableName: 'tbl_talents',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

Talent.belongsTo(User, { as: 'agent', foreignKey: 'agent_id' });
Talent.belongsTo(Workflow, { as: 'workflow', foreignKey: 'workflow_id' });
Talent.belongsTo(Phase, { as: 'current_phase', foreignKey: 'current_phase_id' });
Talent.belongsTo(Stage, { as: 'current_stage', foreignKey: 'current_stage_id' });

module.exports = Talent;
