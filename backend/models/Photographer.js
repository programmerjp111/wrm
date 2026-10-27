const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Photographer = sequelize.define('Photographer', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  type: { type: DataTypes.ENUM('represented', 'out_of_town'), allowNull: false, defaultValue: 'represented' },
  profile_photo: { type: DataTypes.STRING, allowNull: true },
  photographer_style_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  first_name: { type: DataTypes.STRING, allowNull: false },
  last_name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: true },
  phone_number: { type: DataTypes.STRING, allowNull: true },
  website: { type: DataTypes.STRING, allowNull: true },
  resource: { type: DataTypes.STRING, allowNull: true },
  rate: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
  instagram: { type: DataTypes.STRING, allowNull: true },
  bio: { type: DataTypes.TEXT('long'), allowNull: true },
  payment_terms: { type: DataTypes.TEXT('long'), allowNull: true },
}, {
  tableName: 'tbl_photographers',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

Photographer.associate = (models) => {
  Photographer.belongsTo(models.PhotographerStyle, { as: 'style', foreignKey: 'photographer_style_id' });
};

module.exports = Photographer;
