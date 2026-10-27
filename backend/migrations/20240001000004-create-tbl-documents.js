'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_documents', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      parent_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
      name: { type: Sequelize.STRING, allowNull: false },
      type: { type: Sequelize.ENUM('folder', 'file'), allowNull: false },
      file_path: { type: Sequelize.STRING(500), allowNull: true },
      size: { type: Sequelize.STRING, allowNull: true },
      mime_type: { type: Sequelize.STRING, allowNull: true },
      created_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      option_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.addIndex('tbl_documents', ['parent_id']);
    await queryInterface.addIndex('tbl_documents', ['option_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tbl_documents');
  },
};
