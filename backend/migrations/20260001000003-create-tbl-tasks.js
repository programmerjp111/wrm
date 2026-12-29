'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_tasks', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      workflow_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        references: {
          model: 'tbl_workflows',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      phase_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        references: {
          model: 'tbl_phases',
          key: 'id',
        },
        onDelete: 'CASCADE',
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
        onDelete: 'SET NULL',
      },
      step_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        references: {
          model: 'tbl_steps',
          key: 'id',
        },
        onDelete: 'SET NULL',
      },
      talent_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
      },
      talent_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      agent_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        references: {
          model: 'tbl_users',
          key: 'id',
        },
        onDelete: 'SET NULL',
      },
      actor: {
        type: Sequelize.ENUM('talent', 'agent'),
        allowNull: false,
        defaultValue: 'talent',
      },
      step_type: {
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
        defaultValue: 'view_content',
      },
      category: {
        type: Sequelize.ENUM('talent_action', 'approvals', 'attendance', 'uploads', 'payments'),
        allowNull: false,
        defaultValue: 'talent_action',
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      action_label: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: null,
      },
      status: {
        type: Sequelize.ENUM('pending', 'in_progress', 'completed', 'approved', 'rejected'),
        allowNull: false,
        defaultValue: 'pending',
      },
      due_date: {
        type: Sequelize.DATE,
        allowNull: true,
        defaultValue: null,
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true,
        defaultValue: null,
      },
      completed_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
      },
      outcome_data: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: null,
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
    await queryInterface.dropTable('tbl_tasks');
  },
};
