'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      const tableDesc = await queryInterface.describeTable('tbl_talent_records', { transaction });
      const hasSubStatus = Boolean(tableDesc.submission_status);
      const hasApprStatus = Boolean(tableDesc.approval_status);

      // Backfill tbl_talent_records.status from approval_status / submission_status
      if (hasSubStatus || hasApprStatus) {
        const apprExpr = hasApprStatus ? 'approval_status' : 'NULL';
        const subExpr = hasSubStatus ? 'submission_status' : 'NULL';
        await queryInterface.sequelize.query(
          `UPDATE tbl_talent_records
           SET status = CASE
             WHEN ${apprExpr} IN ('approved', 'rejected', 'changes_requested') THEN ${apprExpr}
             WHEN ${apprExpr} = 'not_required' AND ${subExpr} IN ('submitted', 'approved') THEN 'completed'
             WHEN ${subExpr} IN ('submitted', 'pending_approval', 'resubmitted', 'rejected', 'changes_requested', 'cancelled', 'in_progress', 'assigned') THEN ${subExpr}
             ELSE status
           END
           WHERE record_type IN ('workflow_action', 'task')`,
          { transaction }
        );
      }

      // Ensure index on status exists and drop old status indexes if present
      const existingIndexes = await queryInterface.showIndex('tbl_talent_records', { transaction });
      const indexNames = new Set((existingIndexes || []).map((idx) => idx.name));
      if (!indexNames.has('idx_talent_records_status')) {
        await queryInterface.addIndex('tbl_talent_records', ['status'], {
          name: 'idx_talent_records_status',
          transaction,
        });
      }
      if (indexNames.has('idx_talent_records_sub_status')) {
        await queryInterface.removeIndex('tbl_talent_records', 'idx_talent_records_sub_status', { transaction });
      }
      if (indexNames.has('idx_talent_records_appr_status')) {
        await queryInterface.removeIndex('tbl_talent_records', 'idx_talent_records_appr_status', { transaction });
      }

      if (hasSubStatus) {
        await queryInterface.removeColumn('tbl_talent_records', 'submission_status', { transaction });
      }
      if (hasApprStatus) {
        await queryInterface.removeColumn('tbl_talent_records', 'approval_status', { transaction });
      }

      // Consolidate audit columns into previous_status / new_status
      const auditDesc = await queryInterface.describeTable('tbl_talent_record_audits', { transaction });
      if (!auditDesc.previous_status) {
        await queryInterface.addColumn(
          'tbl_talent_record_audits',
          'previous_status',
          {
            type: Sequelize.STRING(50),
            allowNull: true,
            defaultValue: null,
            after: 'actor_name',
          },
          { transaction }
        );
      }
      if (!auditDesc.new_status) {
        await queryInterface.addColumn(
          'tbl_talent_record_audits',
          'new_status',
          {
            type: Sequelize.STRING(50),
            allowNull: true,
            defaultValue: null,
            after: 'previous_status',
          },
          { transaction }
        );
      }

      if (auditDesc.previous_submission_status || auditDesc.previous_approval_status) {
        const prevAppr = auditDesc.previous_approval_status ? 'previous_approval_status' : 'NULL';
        const prevSub = auditDesc.previous_submission_status ? 'previous_submission_status' : 'NULL';
        const nextAppr = auditDesc.new_approval_status ? 'new_approval_status' : 'NULL';
        const nextSub = auditDesc.new_submission_status ? 'new_submission_status' : 'NULL';
        await queryInterface.sequelize.query(
          `UPDATE tbl_talent_record_audits
           SET previous_status = COALESCE(
             NULLIF(${prevAppr}, 'pending'),
             ${prevSub}
           ),
           new_status = COALESCE(
             NULLIF(${nextAppr}, 'pending'),
             ${nextSub}
           )`,
          { transaction }
        );
      }

      if (auditDesc.previous_submission_status) {
        await queryInterface.removeColumn('tbl_talent_record_audits', 'previous_submission_status', { transaction });
      }
      if (auditDesc.new_submission_status) {
        await queryInterface.removeColumn('tbl_talent_record_audits', 'new_submission_status', { transaction });
      }
      if (auditDesc.previous_approval_status) {
        await queryInterface.removeColumn('tbl_talent_record_audits', 'previous_approval_status', { transaction });
      }
      if (auditDesc.new_approval_status) {
        await queryInterface.removeColumn('tbl_talent_record_audits', 'new_approval_status', { transaction });
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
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

      await queryInterface.addIndex('tbl_talent_records', ['submission_status'], {
        name: 'idx_talent_records_sub_status',
        transaction,
      });
      await queryInterface.addIndex('tbl_talent_records', ['approval_status'], {
        name: 'idx_talent_records_appr_status',
        transaction,
      });

      await queryInterface.removeIndex('tbl_talent_records', 'idx_talent_records_status', { transaction }).catch(() => {});

      await queryInterface.addColumn(
        'tbl_talent_record_audits',
        'previous_submission_status',
        { type: Sequelize.STRING(50), allowNull: true, defaultValue: null },
        { transaction }
      );
      await queryInterface.addColumn(
        'tbl_talent_record_audits',
        'new_submission_status',
        { type: Sequelize.STRING(50), allowNull: true, defaultValue: null },
        { transaction }
      );
      await queryInterface.addColumn(
        'tbl_talent_record_audits',
        'previous_approval_status',
        { type: Sequelize.STRING(50), allowNull: true, defaultValue: null },
        { transaction }
      );
      await queryInterface.addColumn(
        'tbl_talent_record_audits',
        'new_approval_status',
        { type: Sequelize.STRING(50), allowNull: true, defaultValue: null },
        { transaction }
      );

      await queryInterface.removeColumn('tbl_talent_record_audits', 'previous_status', { transaction });
      await queryInterface.removeColumn('tbl_talent_record_audits', 'new_status', { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};
