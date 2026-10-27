'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_agency_details', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      business_name: { type: Sequelize.STRING, allowNull: false },
      contact_email: { type: Sequelize.STRING, allowNull: false },
      instagram: { type: Sequelize.STRING, defaultValue: '' },
      facebook: { type: Sequelize.STRING, defaultValue: '' },
      address: { type: Sequelize.TEXT },
      timezone: { type: Sequelize.STRING, defaultValue: 'America/Denver' },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('tbl_agency_details');
  },
};
