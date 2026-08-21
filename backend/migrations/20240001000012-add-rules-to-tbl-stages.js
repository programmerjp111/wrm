'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('tbl_stages', 'rules', {
      type: Sequelize.JSON,
      allowNull: true,
      defaultValue: null,
      after: 'duration',
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('tbl_stages', 'rules');
  },
};
