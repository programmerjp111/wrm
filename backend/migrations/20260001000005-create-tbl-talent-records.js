'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.createTable(
        'tbl_talent_records',
        {
          id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
          },
          talent_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            references: {
              model: 'tbl_talents',
              key: 'id',
            },
            onDelete: 'CASCADE',
          },
          record_type: {
            type: Sequelize.STRING(50),
            allowNull: false,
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
          status: {
            type: Sequelize.STRING(50),
            allowNull: false,
            defaultValue: 'pending',
          },
          priority: {
            type: Sequelize.ENUM('low', 'medium', 'high', 'urgent'),
            allowNull: true,
            defaultValue: 'medium',
          },
          assigned_to: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true,
            defaultValue: null,
            references: {
              model: 'tbl_users',
              key: 'id',
            },
            onDelete: 'SET NULL',
          },
          due_date: {
            type: Sequelize.DATE,
            allowNull: true,
            defaultValue: null,
          },
          start_date: {
            type: Sequelize.DATE,
            allowNull: true,
            defaultValue: null,
          },
          completed_at: {
            type: Sequelize.DATE,
            allowNull: true,
            defaultValue: null,
          },
          file_path: {
            type: Sequelize.TEXT,
            allowNull: true,
            defaultValue: null,
          },
          file_name: {
            type: Sequelize.STRING(255),
            allowNull: true,
            defaultValue: null,
          },
          file_type: {
            type: Sequelize.STRING(100),
            allowNull: true,
            defaultValue: null,
          },
          metadata: {
            type: Sequelize.JSON,
            allowNull: true,
            defaultValue: null,
          },
          sort_order: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0,
          },
          created_by: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true,
            defaultValue: null,
            references: {
              model: 'tbl_users',
              key: 'id',
            },
            onDelete: 'SET NULL',
          },
          updated_by: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true,
            defaultValue: null,
            references: {
              model: 'tbl_users',
              key: 'id',
            },
            onDelete: 'SET NULL',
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
          deleted_at: {
            type: Sequelize.DATE,
            allowNull: true,
            defaultValue: null,
          },
        },
        { transaction }
      );

      await queryInterface.addIndex('tbl_talent_records', ['talent_id', 'record_type'], {
        name: 'idx_talent_records_talent_type',
        transaction,
      });
      await queryInterface.addIndex('tbl_talent_records', ['status'], {
        name: 'idx_talent_records_status',
        transaction,
      });
      await queryInterface.addIndex('tbl_talent_records', ['assigned_to'], {
        name: 'idx_talent_records_assigned_to',
        transaction,
      });
      await queryInterface.addIndex('tbl_talent_records', ['due_date'], {
        name: 'idx_talent_records_due_date',
        transaction,
      });
      await queryInterface.addIndex('tbl_talent_records', ['deleted_at'], {
        name: 'idx_talent_records_deleted_at',
        transaction,
      });

      // Safe transactional migration of any existing talent-linked tasks from tbl_tasks
      const [taskRows] = await queryInterface.sequelize.query(
        `SELECT t.* FROM tbl_tasks t INNER JOIN tbl_talents tl ON tl.id = t.talent_id WHERE t.talent_id IS NOT NULL`,
        { transaction }
      );

      if (taskRows.length > 0) {
        const now = new Date();
        const records = taskRows.map((t, idx) => ({
          talent_id: t.talent_id,
          record_type: 'task',
          title: t.title,
          description: t.description || null,
          status: t.status || 'pending',
          priority: 'medium',
          assigned_to: t.agent_id || null,
          due_date: t.due_date || null,
          start_date: t.created_at || now,
          completed_at: t.completed_at || null,
          file_path: null,
          file_name: null,
          file_type: null,
          metadata: JSON.stringify({
            legacy_task_id: t.id,
            workflow_id: t.workflow_id || null,
            phase_id: t.phase_id || null,
            stage_id: t.stage_id || null,
            option_id: t.option_id || null,
            step_id: t.step_id || null,
            actor: t.actor || 'talent',
            step_type: t.step_type || null,
            category: t.category || 'talent_action',
            action_label: t.action_label || null,
            outcome_data: t.outcome_data || null,
          }),
          sort_order: idx + 1,
          created_by: null,
          updated_by: t.completed_by || null,
          created_at: t.created_at || now,
          updated_at: t.updated_at || now,
          deleted_at: null,
        }));

        await queryInterface.bulkInsert('tbl_talent_records', records, { transaction });
      }

      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tbl_talent_records');
  },
};
