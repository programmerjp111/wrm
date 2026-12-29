const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const TalentRecord = require('./TalentRecord');
const Talent = require('./Talent');

const TalentRecordAudit = sequelize.define('TalentRecordAudit', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  },
  record_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
  talent_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
  action: {
    type: DataTypes.STRING(60),
    allowNull: false,
  },
  actor_type: {
    type: DataTypes.ENUM('talent', 'agent', 'admin', 'system'),
    allowNull: false,
    defaultValue: 'system',
  },
  actor_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    defaultValue: null,
  },
  actor_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: null,
  },
  previous_submission_status: {
    type: DataTypes.STRING(50),
    allowNull: true,
    defaultValue: null,
  },
  new_submission_status: {
    type: DataTypes.STRING(50),
    allowNull: true,
    defaultValue: null,
  },
  previous_approval_status: {
    type: DataTypes.STRING(50),
    allowNull: true,
    defaultValue: null,
  },
  new_approval_status: {
    type: DataTypes.STRING(50),
    allowNull: true,
    defaultValue: null,
  },
  comment: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: null,
  },
  submission_snapshot: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('submission_snapshot');
      if (!val) return null;
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
}, {
  tableName: 'tbl_talent_record_audits',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
});

TalentRecordAudit.belongsTo(TalentRecord, { as: 'record', foreignKey: 'record_id' });
TalentRecord.hasMany(TalentRecordAudit, { as: 'audits', foreignKey: 'record_id' });
TalentRecordAudit.belongsTo(Talent, { as: 'talent', foreignKey: 'talent_id' });

module.exports = TalentRecordAudit;
