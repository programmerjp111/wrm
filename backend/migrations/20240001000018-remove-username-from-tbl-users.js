'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.removeColumn('tbl_users', 'username');
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn('tbl_users', 'username', {
      type: Sequelize.STRING,
      allowNull: true,
      after: 'type',
    });
  },
};
