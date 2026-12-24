'use strict';

/**
 * optional_id points to the parent/guardian's login row in tbl_talent_logins
 * (same as the legacy schema), so setting cc_email can resolve the linked login id.
 */
module.exports = {
  async up(queryInterface) {
    const qi = queryInterface;
    const sequelize = qi.sequelize;

    // Clear any optional_id values that do not match a login row before adding the FK.
    await sequelize.query(`
      UPDATE tbl_talents t
      LEFT JOIN tbl_talent_logins l ON l.id = t.optional_id
      SET t.optional_id = NULL
      WHERE t.optional_id IS NOT NULL
        AND l.id IS NULL
    `);

    const [fks] = await sequelize.query(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.TABLE_CONSTRAINTS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'tbl_talents'
        AND CONSTRAINT_NAME = 'fk_talents_optional_id'
    `);
    if (fks.length) {
      await qi.removeConstraint('tbl_talents', 'fk_talents_optional_id');
    }

    // optional_id must match tbl_talent_logins.id (BIGINT UNSIGNED).
    await sequelize.query(`
      ALTER TABLE tbl_talents
        MODIFY COLUMN optional_id bigint unsigned NULL DEFAULT NULL
    `);

    await qi.addConstraint('tbl_talents', {
      fields: ['optional_id'],
      type: 'foreign key',
      name: 'fk_talents_optional_id',
      references: { table: 'tbl_talent_logins', field: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
  },

  async down(queryInterface) {
    const qi = queryInterface;
    const sequelize = qi.sequelize;

    const [fks] = await sequelize.query(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.TABLE_CONSTRAINTS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'tbl_talents'
        AND CONSTRAINT_NAME = 'fk_talents_optional_id'
    `);
    if (fks.length) {
      await qi.removeConstraint('tbl_talents', 'fk_talents_optional_id');
    }

    await sequelize.query(`
      UPDATE tbl_talents t
      LEFT JOIN tbl_talents p ON p.id = t.optional_id
      SET t.optional_id = NULL
      WHERE t.optional_id IS NOT NULL
        AND p.id IS NULL
    `);

    await qi.addConstraint('tbl_talents', {
      fields: ['optional_id'],
      type: 'foreign key',
      name: 'fk_talents_optional_id',
      references: { table: 'tbl_talents', field: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
  },
};
