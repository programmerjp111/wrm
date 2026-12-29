'use strict';

/**
 * Creates tbl_talent_logins in the new database.
 *
 * Legacy schema improvements:
 * - real FK to tbl_talents(id) with ON DELETE CASCADE
 * - unique email + unique talent_id (one login row per talent profile)
 * - indexes for active-login lookups
 * - existing talents with a password are back-filled without modifying tbl_talents
 *
 * Each parent/child talent keeps its own login row, so both can log in
 * independently and switch between linked profiles via tbl_talents.optional_id.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    if (!tables.includes('tbl_talent_logins')) {
      await queryInterface.createTable('tbl_talent_logins', {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          primaryKey: true,
          autoIncrement: true,
          allowNull: false,
        },
        talent_id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
        },
        email: {
          type: Sequelize.STRING(255),
          allowNull: false,
        },
        password: {
          type: Sequelize.STRING(255),
          allowNull: false,
        },
        device_id: {
          type: Sequelize.STRING(255),
          allowNull: true,
          defaultValue: null,
        },
        token: {
          type: Sequelize.TEXT,
          allowNull: true,
          defaultValue: null,
        },
        fcm_token: {
          type: Sequelize.STRING(255),
          allowNull: true,
          defaultValue: null,
        },
        is_active: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
        is_password_updated: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
        last_login_at: {
          type: Sequelize.DATE,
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

      await queryInterface.addIndex('tbl_talent_logins', ['email'], {
        name: 'uq_talent_logins_email',
        unique: true,
      });
      await queryInterface.addIndex('tbl_talent_logins', ['talent_id'], {
        name: 'uq_talent_logins_talent_id',
        unique: true,
      });
      await queryInterface.addIndex('tbl_talent_logins', ['is_active'], {
        name: 'idx_talent_logins_active',
      });
      await queryInterface.addConstraint('tbl_talent_logins', {
        fields: ['talent_id'],
        type: 'foreign key',
        name: 'fk_talent_logins_talent',
        references: { table: 'tbl_talents', field: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      });
    }

    // Back-fill login rows for existing talents that already have a password.
    await queryInterface.sequelize.query(`
      INSERT INTO tbl_talent_logins
        (talent_id, email, password, is_active, is_password_updated, created_at, updated_at)
      SELECT
        t.id,
        t.email,
        t.password,
        CASE WHEN t.status = 'inactive' THEN 0 ELSE 1 END,
        0,
        t.created_at,
        t.updated_at
      FROM tbl_talents t
      LEFT JOIN tbl_talent_logins l ON l.talent_id = t.id
      WHERE t.password IS NOT NULL
        AND t.password <> ''
        AND l.id IS NULL
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tbl_talent_logins');
  },
};
