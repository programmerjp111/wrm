const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AgencyDetail = sequelize.define('AgencyDetail', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  business_name: { type: DataTypes.STRING, allowNull: false },
  contact_email: { type: DataTypes.STRING, allowNull: false },
  instagram: { type: DataTypes.STRING, defaultValue: '' },
  facebook: { type: DataTypes.STRING, defaultValue: '' },
  address: { type: DataTypes.TEXT, defaultValue: '' },
  timezone: { type: DataTypes.STRING, defaultValue: 'America/Denver' },
}, {
  tableName: 'tbl_agency_details',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = AgencyDetail;
