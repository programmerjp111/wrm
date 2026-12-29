const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Talent = require('./Talent');
const User = require('./User');
const Workflow = require('./Workflow');
const Stage = require('./Stage');
const Step = require('./Step');

const TalentRecord = sequelize.define('TalentRecord', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  },
  talent_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  workflow_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  stage_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  step_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  journey_record_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  record_type: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  },
  status: {
    type: DataTypes.STRING(50),
    allowNull: false,
    defaultValue: 'pending',
  },
  submission_status: {
    type: DataTypes.ENUM(
      'assigned',
      'in_progress',
      'submitted',
      'pending_approval',
      'approved',
      'rejected',
      'changes_requested',
      'resubmitted',
      'cancelled'
    ),
    allowNull: false,
    defaultValue: 'assigned',
  },
  approval_status: {
    type: DataTypes.ENUM('not_required', 'pending', 'approved', 'rejected', 'changes_requested'),
    allowNull: false,
    defaultValue: 'pending',
  },
  is_mandatory: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
    allowNull: true,
    defaultValue: 'medium',
  },
  assigned_to: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  due_date: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null,
  },
  start_date: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null,
  },
  completed_at: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null,
  },
  submitted_at: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null,
  },
  submitted_by: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  reviewed_by: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  reviewed_at: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null,
  },
  rejection_reason: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  },
  reviewer_notes: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  },
  file_path: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  },
  file_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: null,
  },
  file_type: {
    type: DataTypes.STRING(100),
    allowNull: true,
    defaultValue: null,
  },
  metadata: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('metadata');
      if (!val) return {};
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
  submission_data: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('submission_data');
      if (!val) return null;
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
  sort_order: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  created_by: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  updated_by: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
}, {
  tableName: 'tbl_talent_records',
  timestamps: true,
  paranoid: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  deletedAt: 'deleted_at',
});

TalentRecord.belongsTo(Talent, { as: 'talent', foreignKey: 'talent_id' });
Talent.hasMany(TalentRecord, { as: 'records', foreignKey: 'talent_id' });
TalentRecord.belongsTo(User, { as: 'assignee', foreignKey: 'assigned_to' });
TalentRecord.belongsTo(User, { as: 'creator', foreignKey: 'created_by' });
TalentRecord.belongsTo(User, { as: 'updater', foreignKey: 'updated_by' });
TalentRecord.belongsTo(User, { as: 'reviewer', foreignKey: 'reviewed_by' });
TalentRecord.belongsTo(Workflow, { as: 'workflow', foreignKey: 'workflow_id' });
TalentRecord.belongsTo(Stage, { as: 'stage', foreignKey: 'stage_id' });
TalentRecord.belongsTo(Step, { as: 'step', foreignKey: 'step_id' });

module.exports = TalentRecord;
