'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('tbl_stages', 'agent', {
      type: Sequelize.STRING,
      allowNull: true,
      after: 'description',
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('tbl_stages', 'agent');
  },
};
