const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Workflow = require('./Workflow');
const Phase = require('./Phase');
const Stage = require('./Stage');
const Step = require('./Step');
const User = require('./User');

const Task = sequelize.define('Task', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  },
  workflow_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  phase_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  stage_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
  option_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  step_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  talent_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  talent_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: null,
  },
  agent_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  actor: {
    type: DataTypes.ENUM('talent', 'agent'),
    allowNull: false,
    defaultValue: 'talent',
  },
  step_type: {
    type: DataTypes.ENUM(
      'view_content',
      'sign_document',
      'provide_access',
      'talent_confirmation',
      'calendly',
      'vimeo',
      'view_resources',
      'upload_files',
      'complete_quiz',
      'assign_agent',
      'mark_attendance',
      'agent_approval'
    ),
    allowNull: false,
    defaultValue: 'view_content',
  },
  category: {
    type: DataTypes.ENUM('talent_action', 'approvals', 'attendance', 'uploads', 'payments'),
    allowNull: false,
    defaultValue: 'talent_action',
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
  action_label: {
    type: DataTypes.STRING(100),
    allowNull: true,
    defaultValue: null,
  },
  status: {
    type: DataTypes.ENUM('pending', 'in_progress', 'completed', 'approved', 'rejected'),
    allowNull: false,
    defaultValue: 'pending',
  },
  due_date: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null,
  },
  completed_at: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null,
  },
  completed_by: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  outcome_data: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('outcome_data');
      if (!val) return null;
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
}, {
  tableName: 'tbl_tasks',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

Task.belongsTo(Workflow, { as: 'workflow', foreignKey: 'workflow_id' });
Task.belongsTo(Phase, { as: 'phase', foreignKey: 'phase_id' });
Task.belongsTo(Stage, { as: 'stage', foreignKey: 'stage_id' });
Task.belongsTo(Stage, { as: 'option', foreignKey: 'option_id' });
Task.belongsTo(Step, { as: 'step', foreignKey: 'step_id' });
Task.belongsTo(User, { as: 'agent', foreignKey: 'agent_id' });

module.exports = Task;
