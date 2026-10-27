const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Step = sequelize.define('Step', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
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
  group_name: {
    type: DataTypes.STRING(100),
    allowNull: true,
    defaultValue: null,
  },
  type: {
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
  },
  actor: {
    type: DataTypes.ENUM('talent', 'agent'),
    allowNull: false,
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  outcomes: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('outcomes');
      if (!val) return [];
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
  conditions: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('conditions');
      if (!val) return [];
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
  settings: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('settings');
      if (!val) return {};
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
  sort_order: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
}, {
  tableName: 'tbl_steps',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = Step;
