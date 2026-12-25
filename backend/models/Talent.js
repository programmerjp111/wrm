const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Workflow = require('./Workflow');
const Phase = require('./Phase');
const Stage = require('./Stage');
const TalentLogin = require('./TalentLogin');

const Talent = sequelize.define('Talent', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  talent_code: { type: DataTypes.STRING(255), allowNull: false, unique: true },
  login_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
  optional_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, defaultValue: null },
  email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
  cc_email: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },
  first_name: { type: DataTypes.STRING(255), allowNull: false },
  last_name: { type: DataTypes.STRING(255), allowNull: false, defaultValue: '' },
  // Read-only compatibility field for clients that still expect full_name.
  full_name: {
    type: DataTypes.VIRTUAL,
    get() {
      return [this.getDataValue('first_name'), this.getDataValue('last_name')]
        .filter(Boolean)
        .join(' ')
        .trim();
    },
  },
  profile_photo: { type: DataTypes.TEXT, allowNull: true },
  phone_number: { type: DataTypes.STRING(255), allowNull: true },
  instagram: { type: DataTypes.STRING(255), allowNull: true },
  tiktok: { type: DataTypes.STRING(255), allowNull: true },
  guardian_first_name: { type: DataTypes.STRING(255), allowNull: true },
  guardian_last_name: { type: DataTypes.STRING(255), allowNull: true },
  guardian_phone: { type: DataTypes.STRING(255), allowNull: true },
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
  deleted_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
  deleted_reason: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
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
Talent.belongsTo(TalentLogin, { as: 'login', foreignKey: 'login_id' });
TalentLogin.hasOne(Talent, { as: 'talent', foreignKey: 'login_id' });
Talent.belongsTo(TalentLogin, { as: 'parent_login', foreignKey: 'optional_id' });
TalentLogin.hasMany(Talent, { as: 'switchable_profiles', foreignKey: 'optional_id' });

module.exports = Talent;
