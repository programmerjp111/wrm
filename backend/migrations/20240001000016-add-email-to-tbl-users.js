'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('tbl_users', 'email', {
      type: Sequelize.STRING,
      allowNull: true,
      after: 'phone_number',
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('tbl_users', 'email');
  },
};
