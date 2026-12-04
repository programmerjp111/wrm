'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_talents', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      // Identity & Contact
      full_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      preferred_name: {
        type: Sequelize.STRING(150),
        allowNull: true,
        defaultValue: null,
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      password: {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      phone: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      dob: {
        type: Sequelize.DATEONLY,
        allowNull: true,
        defaultValue: null,
      },
      profile_photo: {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      address: {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      instagram: {
        type: Sequelize.STRING(150),
        allowNull: true,
        defaultValue: null,
      },
      tiktok: {
        type: Sequelize.STRING(150),
        allowNull: true,
        defaultValue: null,
      },
      // Guardian & Emergency Contact
      guardian_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      guardian_email: {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      guardian_phone: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      emergency_contact_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      emergency_contact_phone: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      // Agency & Workflow Assignment
      type: {
        type: Sequelize.ENUM('Model', 'Talent', 'Both'),
        allowNull: false,
        defaultValue: 'Model',
      },
      division: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: null,
      },
      location: {
        type: Sequelize.ENUM('In town', 'Out of town'),
        allowNull: false,
        defaultValue: 'In town',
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
      workflow_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        references: {
          model: 'tbl_workflows',
          key: 'id',
        },
        onDelete: 'SET NULL',
      },
      current_phase_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        references: {
          model: 'tbl_phases',
          key: 'id',
        },
        onDelete: 'SET NULL',
      },
      current_stage_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        references: {
          model: 'tbl_stages',
          key: 'id',
        },
        onDelete: 'SET NULL',
      },
      optional_stages: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: null,
      },
      assigned_options: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: null,
      },
      signed_at: {
        type: Sequelize.DATEONLY,
        allowNull: true,
        defaultValue: null,
      },
      status: {
        type: Sequelize.ENUM('invited', 'active', 'pending_phase', 'completed', 'inactive'),
        allowNull: false,
        defaultValue: 'invited',
      },
      // Measurements
      height: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      bust: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      waist: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      hips: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      shoe: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      dress: {
        type: Sequelize.STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      hair: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: null,
      },
      eyes: {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: null,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('tbl_talents', ['agent_id']);
    await queryInterface.addIndex('tbl_talents', ['workflow_id']);
    await queryInterface.addIndex('tbl_talents', ['current_stage_id']);
    await queryInterface.addIndex('tbl_talents', ['status']);
    await queryInterface.addIndex('tbl_talents', ['type']);
    await queryInterface.addIndex('tbl_talents', ['division']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tbl_talents');
  },
};
