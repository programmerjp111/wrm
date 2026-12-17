'use strict';

module.exports = {
  async up(queryInterface) {
    const tableDesc = await queryInterface.describeTable('tbl_talents');
    if (tableDesc.shoe) {
      await queryInterface.removeColumn('tbl_talents', 'shoe');
    }
    if (tableDesc.dress) {
      await queryInterface.removeColumn('tbl_talents', 'dress');
    }
  },
  async down(queryInterface, Sequelize) {
    const tableDesc = await queryInterface.describeTable('tbl_talents');
    if (!tableDesc.shoe) {
      await queryInterface.addColumn('tbl_talents', 'shoe', {
        type: Sequelize.STRING(50),
        allowNull: true,
        after: 'hips',
      });
    }
    if (!tableDesc.dress) {
      await queryInterface.addColumn('tbl_talents', 'dress', {
        type: Sequelize.STRING(50),
        allowNull: true,
        after: 'shoe',
      });
    }
  },
};
