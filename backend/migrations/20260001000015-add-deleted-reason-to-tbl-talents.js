'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('tbl_talents');
    if (!tableInfo.deleted_reason) {
      await queryInterface.addColumn('tbl_talents', 'deleted_reason', {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: null,
      });
    }
  },

  async down(queryInterface) {
    const tableInfo = await queryInterface.describeTable('tbl_talents');
    if (tableInfo.deleted_reason) {
      await queryInterface.removeColumn('tbl_talents', 'deleted_reason');
    }
  },
};
