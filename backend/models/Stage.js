const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Phase = require('./Phase');

const Stage = sequelize.define('Stage', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  phase_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  parent_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  agent_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  duration: { type: DataTypes.INTEGER, allowNull: true, comment: 'Days' },
  rules: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: null,
    get() {
      const val = this.getDataValue('rules');
      if (!val) return [];
      return typeof val === 'string' ? JSON.parse(val) : val;
    },
  },
  sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, {
  tableName: 'tbl_stages',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

const Step = require('./Step');

Stage.hasMany(Stage, { as: 'options', foreignKey: 'parent_id' });
Stage.belongsTo(Stage, { as: 'parent', foreignKey: 'parent_id' });
Stage.belongsTo(Phase, { as: 'phase', foreignKey: 'phase_id' });
Stage.belongsTo(User, { as: 'agent', foreignKey: 'agent_id' });
Stage.hasMany(Step, { as: 'steps', foreignKey: 'stage_id' });
Stage.hasMany(Step, { as: 'option_steps', foreignKey: 'option_id' });
Step.belongsTo(Stage, { as: 'stage', foreignKey: 'stage_id' });
Step.belongsTo(Stage, { as: 'option', foreignKey: 'option_id' });

module.exports = Stage;
