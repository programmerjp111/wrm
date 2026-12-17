'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.addColumn(
        'tbl_talent_records',
        'workflow_id',
        {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: true,
          defaultValue: null,
          after: 'talent_id',
          references: { model: 'tbl_workflows', key: 'id' },
          onDelete: 'SET NULL',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'stage_id',
        {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: true,
          defaultValue: null,
          after: 'workflow_id',
          references: { model: 'tbl_stages', key: 'id' },
          onDelete: 'SET NULL',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'step_id',
        {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: true,
          defaultValue: null,
          after: 'stage_id',
          references: { model: 'tbl_steps', key: 'id' },
          onDelete: 'SET NULL',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'journey_record_id',
        {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: true,
          defaultValue: null,
          after: 'step_id',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'submission_status',
        {
          type: Sequelize.ENUM(
            'assigned',
            'in_progress',
            'submitted',
            'pending_approval',
            'approved',
            'rejected',
            'changes_requested',
            'resubmitted',
            'cancelled'
          ),
          allowNull: false,
          defaultValue: 'assigned',
          after: 'status',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'approval_status',
        {
          type: Sequelize.ENUM('not_required', 'pending', 'approved', 'rejected', 'changes_requested'),
          allowNull: false,
          defaultValue: 'pending',
          after: 'submission_status',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'is_mandatory',
        {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          after: 'approval_status',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'submission_data',
        {
          type: Sequelize.JSON,
          allowNull: true,
          defaultValue: null,
          after: 'metadata',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'submitted_at',
        {
          type: Sequelize.DATE,
          allowNull: true,
          defaultValue: null,
          after: 'completed_at',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'submitted_by',
        {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: true,
          defaultValue: null,
          after: 'submitted_at',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'reviewed_by',
        {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: true,
          defaultValue: null,
          after: 'submitted_by',
          references: { model: 'tbl_users', key: 'id' },
          onDelete: 'SET NULL',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'reviewed_at',
        {
          type: Sequelize.DATE,
          allowNull: true,
          defaultValue: null,
          after: 'reviewed_by',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'rejection_reason',
        {
          type: Sequelize.TEXT,
          allowNull: true,
          defaultValue: null,
          after: 'reviewed_at',
        },
        { transaction }
      );

      await queryInterface.addColumn(
        'tbl_talent_records',
        'reviewer_notes',
        {
          type: Sequelize.TEXT,
          allowNull: true,
          defaultValue: null,
          after: 'rejection_reason',
        },
        { transaction }
      );

      await queryInterface.addIndex('tbl_talent_records', ['workflow_id'], { name: 'idx_talent_records_workflow', transaction });
      await queryInterface.addIndex('tbl_talent_records', ['stage_id'], { name: 'idx_talent_records_stage', transaction });
      await queryInterface.addIndex('tbl_talent_records', ['journey_record_id'], { name: 'idx_talent_records_journey', transaction });
      await queryInterface.addIndex('tbl_talent_records', ['submission_status'], { name: 'idx_talent_records_sub_status', transaction });
      await queryInterface.addIndex('tbl_talent_records', ['approval_status'], { name: 'idx_talent_records_appr_status', transaction });

      // Audit trail table for submissions, approvals, rejections, change requests & resubmissions
      await queryInterface.createTable(
        'tbl_talent_record_audits',
        {
          id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
          },
          record_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            references: { model: 'tbl_talent_records', key: 'id' },
            onDelete: 'CASCADE',
          },
          talent_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            references: { model: 'tbl_talents', key: 'id' },
            onDelete: 'CASCADE',
          },
          action: {
            type: Sequelize.STRING(60),
            allowNull: false,
          },
          actor_type: {
            type: Sequelize.ENUM('talent', 'agent', 'admin', 'system'),
            allowNull: false,
            defaultValue: 'system',
          },
          actor_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true,
            defaultValue: null,
          },
          actor_name: {
            type: Sequelize.STRING(255),
            allowNull: true,
            defaultValue: null,
          },
          previous_submission_status: {
            type: Sequelize.STRING(50),
            allowNull: true,
            defaultValue: null,
          },
          new_submission_status: {
            type: Sequelize.STRING(50),
            allowNull: true,
            defaultValue: null,
          },
          previous_approval_status: {
            type: Sequelize.STRING(50),
            allowNull: true,
            defaultValue: null,
          },
          new_approval_status: {
            type: Sequelize.STRING(50),
            allowNull: true,
            defaultValue: null,
          },
          comment: {
            type: Sequelize.TEXT,
            allowNull: true,
            defaultValue: null,
          },
          submission_snapshot: {
            type: Sequelize.JSON,
            allowNull: true,
            defaultValue: null,
          },
          created_at: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
          },
        },
        { transaction }
      );

      await queryInterface.addIndex('tbl_talent_record_audits', ['record_id'], { name: 'idx_record_audits_record', transaction });
      await queryInterface.addIndex('tbl_talent_record_audits', ['talent_id'], { name: 'idx_record_audits_talent', transaction });

      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },

  async down(queryInterface) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.dropTable('tbl_talent_record_audits', { transaction });
      const cols = [
        'reviewer_notes',
        'rejection_reason',
        'reviewed_at',
        'reviewed_by',
        'submitted_by',
        'submitted_at',
        'submission_data',
        'is_mandatory',
        'approval_status',
        'submission_status',
        'journey_record_id',
        'step_id',
        'stage_id',
        'workflow_id',
      ];
      for (const col of cols) {
        await queryInterface.removeColumn('tbl_talent_records', col, { transaction });
      }
      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },
};
