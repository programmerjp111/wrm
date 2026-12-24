'use strict';

/**
 * Adds profile-switch / linked-profile fields to tbl_talents without touching
 * any existing column or data.
 *
 * - cc_email:    optional carbon-copy email (e.g. parent/guardian email on a child profile)
 * - optional_id: linked parent/guardian talent profile id used by the app to switch profiles
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDesc = await queryInterface.describeTable('tbl_talents');

    if (!tableDesc.cc_email) {
      await queryInterface.addColumn('tbl_talents', 'cc_email', {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
        after: 'email',
      });
    }

    if (!tableDesc.optional_id) {
      await queryInterface.addColumn('tbl_talents', 'optional_id', {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
        after: 'cc_email',
      });
    }

    const indexes = await queryInterface.showIndex('tbl_talents');
    if (!indexes.some((idx) => idx.name === 'idx_talents_optional_id')) {
      await queryInterface.addIndex('tbl_talents', ['optional_id'], {
        name: 'idx_talents_optional_id',
      });
    }

    const [constraints] = await queryInterface.sequelize.query(
      `SELECT CONSTRAINT_NAME
         FROM information_schema.TABLE_CONSTRAINTS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'tbl_talents'
          AND CONSTRAINT_NAME = 'fk_talents_optional_id'`
    );
    if (constraints.length === 0) {
      await queryInterface.addConstraint('tbl_talents', {
        fields: ['optional_id'],
        type: 'foreign key',
        name: 'fk_talents_optional_id',
        references: { table: 'tbl_talents', field: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      });
    }
  },

  async down(queryInterface) {
    const [constraints] = await queryInterface.sequelize.query(
      `SELECT CONSTRAINT_NAME
         FROM information_schema.TABLE_CONSTRAINTS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'tbl_talents'
          AND CONSTRAINT_NAME = 'fk_talents_optional_id'`
    );
    if (constraints.length > 0) {
      await queryInterface.removeConstraint('tbl_talents', 'fk_talents_optional_id');
    }

    const indexes = await queryInterface.showIndex('tbl_talents');
    if (indexes.some((idx) => idx.name === 'idx_talents_optional_id')) {
      await queryInterface.removeIndex('tbl_talents', 'idx_talents_optional_id');
    }

    const tableDesc = await queryInterface.describeTable('tbl_talents');
    if (tableDesc.optional_id) {
      await queryInterface.removeColumn('tbl_talents', 'optional_id');
    }
    if (tableDesc.cc_email) {
      await queryInterface.removeColumn('tbl_talents', 'cc_email');
    }
  },
};
