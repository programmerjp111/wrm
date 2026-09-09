'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('tbl_documents');
    if (tableInfo.stage_id && !tableInfo.option_id) {
      await queryInterface.renameColumn('tbl_documents', 'stage_id', 'option_id');
    } else if (!tableInfo.option_id) {
      await queryInterface.addColumn('tbl_documents', 'option_id', {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        after: 'created_by',
      });
      await queryInterface.addIndex('tbl_documents', ['option_id']);
    }
  },

  async down(queryInterface) {
    const tableInfo = await queryInterface.describeTable('tbl_documents');
    if (tableInfo.option_id) {
      try {
        await queryInterface.removeIndex('tbl_documents', ['option_id']);
      } catch (e) {
        // index might not exist
      }
      await queryInterface.removeColumn('tbl_documents', 'option_id');
    }
  },
};
