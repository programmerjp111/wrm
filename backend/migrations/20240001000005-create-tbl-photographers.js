'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_photographers', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      type: { type: Sequelize.ENUM('represented', 'out_of_town'), allowNull: false, defaultValue: 'represented' },
      profile_photo: { type: Sequelize.STRING, allowNull: true },
      photographer_style_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
        references: { model: 'tbl_photographer_styles', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'SET NULL',
      },
      first_name: { type: Sequelize.STRING, allowNull: false },
      last_name: { type: Sequelize.STRING, allowNull: false },
      email: { type: Sequelize.STRING, allowNull: true },
      phone_number: { type: Sequelize.STRING, allowNull: true },
      website: { type: Sequelize.STRING, allowNull: true },
      resource: { type: Sequelize.STRING, allowNull: true },
      rate: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      instagram: { type: Sequelize.STRING, allowNull: true },
      bio: { type: Sequelize.TEXT('long'), allowNull: true },
      payment_terms: { type: Sequelize.TEXT('long'), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('tbl_photographers');
  },
};
