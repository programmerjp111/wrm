'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_dropbox_docs', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      name: { type: Sequelize.STRING, allowNull: false },
      file_slug: { type: Sequelize.STRING, allowNull: true, defaultValue: null },
      document: { type: Sequelize.STRING(500), allowNull: true },
      template_id: { type: Sequelize.STRING, allowNull: true },
      edit_url: { type: Sequelize.TEXT, allowNull: true },
      expires_at: { type: Sequelize.DATE, allowNull: true },
      status: {
        type: Sequelize.ENUM('draft', 'active', 'not found'),
        allowNull: false,
        defaultValue: 'draft',
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tbl_dropbox_docs');
  },
};
