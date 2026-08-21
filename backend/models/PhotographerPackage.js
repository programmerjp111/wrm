const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PhotographerPackage = sequelize.define('PhotographerPackage', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  photographer_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  photo: { type: DataTypes.STRING, allowNull: true },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT('long'), allowNull: true },
  shoot_duration: { type: DataTypes.STRING, allowNull: true },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
}, {
  tableName: 'tbl_photographer_packages',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = PhotographerPackage;
