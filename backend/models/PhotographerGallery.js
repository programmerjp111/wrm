const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PhotographerGallery = sequelize.define('PhotographerGallery', {
  id:              { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  photographer_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  image:           { type: DataTypes.STRING(500),      allowNull: false },
  size:            { type: DataTypes.STRING,           allowNull: true },
  mime_type:       { type: DataTypes.STRING,           allowNull: true },
  created_by:      { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
}, {
  tableName:  'tbl_photographer_galleries',
  timestamps: true,
  createdAt:  'created_at',
  updatedAt:  'updated_at',
});

module.exports = PhotographerGallery;
