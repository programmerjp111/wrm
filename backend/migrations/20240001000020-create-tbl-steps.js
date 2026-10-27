'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_steps', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      stage_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: 'tbl_stages',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      option_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        references: {
          model: 'tbl_stages',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      group_name: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: null,
      },
      type: {
        type: Sequelize.ENUM(
          'view_content',
          'sign_document',
          'provide_access',
          'talent_confirmation',
          'calendly',
          'vimeo',
          'view_resources',
          'upload_files',
          'complete_quiz',
          'assign_agent',
          'mark_attendance',
          'agent_approval'
        ),
        allowNull: false,
      },
      actor: {
        type: Sequelize.ENUM('talent', 'agent'),
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      content: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      outcomes: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: null,
      },
      conditions: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: null,
      },
      settings: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: null,
      },
      sort_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tbl_steps');
  },
};
