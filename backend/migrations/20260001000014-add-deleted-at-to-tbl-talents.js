'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('tbl_talents');
    if (!tableInfo.deleted_at) {
      await queryInterface.addColumn('tbl_talents', 'deleted_at', {
        type: Sequelize.DATE,
        allowNull: true,
        defaultValue: null,
      });
    }
  },

  async down(queryInterface) {
    const tableInfo = await queryInterface.describeTable('tbl_talents');
    if (tableInfo.deleted_at) {
      await queryInterface.removeColumn('tbl_talents', 'deleted_at');
    }
  },
};
