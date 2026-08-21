'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_photographer_packages', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      photographer_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'tbl_photographers', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      photo: { type: Sequelize.STRING, allowNull: true },
      title: { type: Sequelize.STRING, allowNull: false },
      description: { type: Sequelize.TEXT('long'), allowNull: true },
      shoot_duration: { type: Sequelize.STRING, allowNull: true },
      price: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('tbl_photographer_packages');
  },
};
