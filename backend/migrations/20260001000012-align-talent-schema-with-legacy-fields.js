'use strict';

const crypto = require('crypto');

/**
 * Aligns tbl_talents / tbl_talent_logins with the legacy-compatible field set.
 *
 * tbl_talent_logins:
 *   id, email, password, device_id, token, fcm_token, is_active,
 *   is_password_updated, created_at, updated_at
 *
 * tbl_talents:
 *   id, talent_code, login_id, optional_id, email, cc_email,
 *   first_name, last_name, profile_photo, phone_number, instagram, tiktok,
 *   guardian_first_name, guardian_last_name, guardian_phone, type, division,
 *   location, agent_id, workflow_id, current_phase_id, current_stage_id,
 *   optional_stages, assigned_options (+ created_at/updated_at timestamps)
 *
 * Existing rows are mapped into the new columns before old columns are dropped.
 */

const TALENT_COLUMNS_TO_DROP = [
  'full_name',
  'preferred_name',
  'password',
  'phone',
  'dob',
  'address',
  'guardian_name',
  'guardian_email',
  'emergency_contact_name',
  'emergency_contact_phone',
  'signed_at',
  'status',
  'height',
  'bust',
  'waist',
  'hips',
  'shoe',
  'dress',
  'hair',
  'eyes',
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

function generateTalentCode(length = 7) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

function splitFullName(value) {
  const parts = String(value || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { first: '', last: '' };
  return { first: parts[0], last: parts.slice(1).join(' ') };
}

module.exports = {
  async up(queryInterface, Sequelize) {
    const qi = queryInterface;
    const sequelize = qi.sequelize;

    const tables = await qi.showAllTables();
    const hasLoginTable = tables.includes('tbl_talent_logins');
    let talentDesc = await qi.describeTable('tbl_talents');
    let loginDesc = hasLoginTable ? await qi.describeTable('tbl_talent_logins') : {};

    // 1. Add new talent columns if they are missing.
    if (!talentDesc.talent_code) {
      await qi.addColumn('tbl_talents', 'talent_code', {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
        after: 'id',
      });
    }
    if (!talentDesc.login_id) {
      await qi.addColumn('tbl_talents', 'login_id', {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        defaultValue: null,
      });
    }
    if (!talentDesc.first_name) {
      await qi.addColumn('tbl_talents', 'first_name', {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      });
    }
    if (!talentDesc.last_name) {
      await qi.addColumn('tbl_talents', 'last_name', {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      });
    }
    if (!talentDesc.phone_number) {
      await qi.addColumn('tbl_talents', 'phone_number', {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      });
    }
    if (!talentDesc.guardian_first_name) {
      await qi.addColumn('tbl_talents', 'guardian_first_name', {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      });
    }
    if (!talentDesc.guardian_last_name) {
      await qi.addColumn('tbl_talents', 'guardian_last_name', {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null,
      });
    }
    for (const [col, def] of [
      ['cc_email', { type: Sequelize.STRING(255), allowNull: true, defaultValue: null }],
      ['optional_id', { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, defaultValue: null }],
    ]) {
      if (!talentDesc[col]) {
        await qi.addColumn('tbl_talents', col, def);
      }
    }

    talentDesc = await qi.describeTable('tbl_talents');

    // 2. Ensure the login table exists and has the target columns.
    if (!hasLoginTable) {
      await qi.createTable('tbl_talent_logins', {
        id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
        email: { type: Sequelize.STRING(255), allowNull: false },
        password: { type: Sequelize.STRING(255), allowNull: false },
        device_id: { type: Sequelize.STRING(255), allowNull: true, defaultValue: null },
        token: { type: Sequelize.TEXT, allowNull: true, defaultValue: null },
        fcm_token: { type: Sequelize.STRING(255), allowNull: true, defaultValue: null },
        is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
        is_password_updated: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
      });
    }
    loginDesc = await qi.describeTable('tbl_talent_logins');

    // 3. Link existing login rows to talents.
    if (loginDesc.talent_id) {
      await sequelize.query(`
        UPDATE tbl_talents t
        JOIN tbl_talent_logins l ON l.talent_id = t.id
        SET t.login_id = l.id
        WHERE t.login_id IS NULL
      `);
    }

    // Match by email for any remaining unlinked talents that already have a login row.
    const [unlinkedByEmail] = await sequelize.query(`
      SELECT t.id, l.id AS login_id
      FROM tbl_talents t
      JOIN tbl_talent_logins l ON LOWER(l.email) = LOWER(t.email)
      WHERE t.login_id IS NULL
    `);
    for (const row of unlinkedByEmail) {
      await sequelize.query('UPDATE tbl_talents SET login_id = ? WHERE id = ?', {
        replacements: [row.login_id, row.id],
      });
    }

    // Create login rows for talents that have a legacy password column but no login row yet.
    const [talentsWithoutLogin] = await sequelize.query(`
      SELECT t.id, t.email, ${talentDesc.password ? 't.password' : 'NULL AS password'}${
        talentDesc.status ? ', t.status' : ', NULL AS status'
      }
      FROM tbl_talents t
      WHERE t.login_id IS NULL
    `);
    for (const row of talentsWithoutLogin) {
      if (!row.password) continue;
      const [insertResult] = await sequelize.query(
        `INSERT INTO tbl_talent_logins
           (email, password, is_active, is_password_updated)
         VALUES (?, ?, ?, 0)`,
        { replacements: [row.email, row.password, row.status === 'inactive' ? 0 : 1] }
      );
      const newLoginId = insertResult?.insertId ?? insertResult;
      await sequelize.query('UPDATE tbl_talents SET login_id = ? WHERE id = ?', {
        replacements: [newLoginId, row.id],
      });
    }

    // Sync is_active from legacy talent status when available.
    if (talentDesc.status) {
      await sequelize.query(`
        UPDATE tbl_talent_logins l
        JOIN tbl_talents t ON t.login_id = l.id
        SET l.is_active = CASE WHEN t.status = 'inactive' THEN 0 ELSE 1 END
      `);
    }

    // 4. Migrate old talent columns into new columns.
    const [talentRows] = await sequelize.query(`
      SELECT t.* FROM tbl_talents t
    `);
    for (const row of talentRows) {
      const updates = {};
      if (!row.first_name && row.full_name !== undefined) {
        const { first, last } = splitFullName(row.full_name);
        updates.first_name = first;
        updates.last_name = row.last_name || last;
      }
      if (updates.first_name === undefined && !row.first_name) {
        updates.first_name = '';
      }
      if (updates.last_name === undefined && !row.last_name) {
        updates.last_name = '';
      }
      if ((!row.phone_number || row.phone_number === '') && row.phone) {
        updates.phone_number = row.phone;
      }
      if ((!row.guardian_first_name && !row.guardian_last_name) && row.guardian_name) {
        const { first, last } = splitFullName(row.guardian_name);
        updates.guardian_first_name = first;
        updates.guardian_last_name = last;
      }
      if (!row.talent_code) {
        let code = generateTalentCode();
        // ensure uniqueness
        // eslint-disable-next-line no-await-in-loop
        for (let attempt = 0; attempt < 10; attempt += 1) {
          // eslint-disable-next-line no-await-in-loop
          const [existing] = await sequelize.query(
            'SELECT id FROM tbl_talents WHERE talent_code = ? LIMIT 1',
            { replacements: [code] }
          );
          if (!existing.length) break;
          code = generateTalentCode();
        }
        updates.talent_code = code;
      }
      if (Object.keys(updates).length > 0) {
        const setClause = Object.keys(updates).map((k) => `\`${k}\` = ?`).join(', ');
        await sequelize.query(
          `UPDATE tbl_talents SET ${setClause} WHERE id = ?`,
          { replacements: [...Object.values(updates), row.id] }
        );
      }
    }

    // Make core columns NOT NULL as per legacy schema (login_id must match tbl_talent_logins.id BIGINT UNSIGNED).
    await sequelize.query(`
      ALTER TABLE tbl_talents
        MODIFY COLUMN talent_code varchar(255) NOT NULL,
        MODIFY COLUMN login_id bigint unsigned NULL,
        MODIFY COLUMN first_name varchar(255) NOT NULL,
        MODIFY COLUMN last_name varchar(255) NOT NULL
    `);

    // 5. Add indexes / FK for talent_code and login_id.
    let indexes = await qi.showIndex('tbl_talents');
    if (!indexes.some((i) => i.name === 'uq_talents_talent_code')) {
      await qi.addIndex('tbl_talents', ['talent_code'], {
        name: 'uq_talents_talent_code',
        unique: true,
      });
    }
    if (!indexes.some((i) => i.name === 'idx_talents_login_id')) {
      await qi.addIndex('tbl_talents', ['login_id'], { name: 'idx_talents_login_id' });
    }

    const [loginFks] = await sequelize.query(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.TABLE_CONSTRAINTS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'tbl_talents'
        AND CONSTRAINT_NAME = 'fk_talents_login'
    `);
    if (!loginFks.length) {
      await qi.addConstraint('tbl_talents', {
        fields: ['login_id'],
        type: 'foreign key',
        name: 'fk_talents_login',
        references: { table: 'tbl_talent_logins', field: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      });
    }

    // 6. Drop extra columns from tbl_talent_logins.
    loginDesc = await qi.describeTable('tbl_talent_logins');
    if (loginDesc.talent_id) {
      // Remove FK first if present.
      const [loginColumnFks] = await sequelize.query(`
        SELECT CONSTRAINT_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'tbl_talent_logins'
          AND COLUMN_NAME = 'talent_id'
          AND REFERENCED_TABLE_NAME IS NOT NULL
      `);
      for (const fk of loginColumnFks) {
        // eslint-disable-next-line no-await-in-loop
        await qi.removeConstraint('tbl_talent_logins', fk.CONSTRAINT_NAME);
      }
      const loginIndexes = await qi.showIndex('tbl_talent_logins');
      for (const idx of loginIndexes) {
        if (idx.name !== 'PRIMARY' && idx.fields.length === 1 && idx.fields[0].attribute === 'talent_id') {
          // eslint-disable-next-line no-await-in-loop
          await qi.removeIndex('tbl_talent_logins', idx.name);
        }
      }
      await qi.removeColumn('tbl_talent_logins', 'talent_id');
    }
    loginDesc = await qi.describeTable('tbl_talent_logins');
    if (loginDesc.last_login_at) {
      await qi.removeColumn('tbl_talent_logins', 'last_login_at');
    }
    // Ensure required unique/index exist.
    const loginIndexes = await qi.showIndex('tbl_talent_logins');
    if (!loginIndexes.some((i) => i.name === 'uq_talent_logins_email')) {
      const existingEmailIdx = loginIndexes.find(
        (i) => i.unique && i.fields.length === 1 && i.fields[0].attribute === 'email'
      );
      if (!existingEmailIdx) {
        await qi.addIndex('tbl_talent_logins', ['email'], {
          name: 'uq_talent_logins_email',
          unique: true,
        });
      }
    }
    if (!loginIndexes.some((i) => i.name === 'idx_talent_logins_active')) {
      await qi.addIndex('tbl_talent_logins', ['is_active'], {
        name: 'idx_talent_logins_active',
      });
    }

    // 7. Drop extra columns from tbl_talents.
    talentDesc = await qi.describeTable('tbl_talents');
    for (const col of TALENT_COLUMNS_TO_DROP) {
      if (talentDesc[col]) {
        // eslint-disable-next-line no-await-in-loop
        await qi.removeColumn('tbl_talents', col);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    const qi = queryInterface;
    const sequelize = qi.sequelize;
    const talentDesc = await qi.describeTable('tbl_talents');
    const loginDesc = await qi.describeTable('tbl_talent_logins');

    // Drop new constraints/columns from tbl_talents.
    const [loginFks] = await sequelize.query(`
      SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tbl_talents' AND CONSTRAINT_NAME = 'fk_talents_login'
    `);
    if (loginFks.length) await qi.removeConstraint('tbl_talents', 'fk_talents_login');

    const indexes = await qi.showIndex('tbl_talents');
    for (const name of ['uq_talents_talent_code', 'idx_talents_login_id']) {
      if (indexes.some((i) => i.name === name)) {
        // eslint-disable-next-line no-await-in-loop
        await qi.removeIndex('tbl_talents', name);
      }
    }

    // Re-add legacy columns (best effort, empty).
    const legacyColumns = {
      full_name: { type: Sequelize.STRING(255), allowNull: true },
      preferred_name: { type: Sequelize.STRING(150), allowNull: true },
      password: { type: Sequelize.STRING(255), allowNull: true },
      phone: { type: Sequelize.STRING(50), allowNull: true },
      dob: { type: Sequelize.DATEONLY, allowNull: true },
      address: { type: Sequelize.TEXT, allowNull: true },
      guardian_name: { type: Sequelize.STRING(255), allowNull: true },
      guardian_email: { type: Sequelize.STRING(255), allowNull: true },
      emergency_contact_name: { type: Sequelize.STRING(255), allowNull: true },
      emergency_contact_phone: { type: Sequelize.STRING(50), allowNull: true },
      signed_at: { type: Sequelize.DATEONLY, allowNull: true },
      status: { type: Sequelize.ENUM('invited', 'active', 'pending_phase', 'completed', 'inactive'), allowNull: false, defaultValue: 'invited' },
      height: { type: Sequelize.STRING(50), allowNull: true },
      bust: { type: Sequelize.STRING(50), allowNull: true },
      waist: { type: Sequelize.STRING(50), allowNull: true },
      hips: { type: Sequelize.STRING(50), allowNull: true },
      shoe: { type: Sequelize.STRING(50), allowNull: true },
      dress: { type: Sequelize.STRING(50), allowNull: true },
      hair: { type: Sequelize.STRING(100), allowNull: true },
      eyes: { type: Sequelize.STRING(100), allowNull: true },
    };
    for (const [col, def] of Object.entries(legacyColumns)) {
      if (!talentDesc[col]) {
        // eslint-disable-next-line no-await-in-loop
        await qi.addColumn('tbl_talents', col, def);
      }
    }
    await sequelize.query(`
      UPDATE tbl_talents t
      LEFT JOIN tbl_talent_logins l ON l.id = t.login_id
      SET t.full_name = TRIM(CONCAT_WS(' ', t.first_name, t.last_name)),
          t.phone = t.phone_number,
          t.guardian_name = TRIM(CONCAT_WS(' ', t.guardian_first_name, t.guardian_last_name)),
          t.password = l.password
    `);
    await sequelize.query(`
      UPDATE tbl_talents t
      LEFT JOIN tbl_talent_logins l ON l.id = t.login_id
      SET t.status = CASE WHEN l.is_active = 0 THEN 'inactive' ELSE 'active' END
      WHERE t.status IS NULL OR t.status = 'invited'
    `);

    // Re-add talent_id + last_login_at to login table and link them.
    if (!loginDesc.talent_id) {
      await qi.addColumn('tbl_talent_logins', 'talent_id', {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
      });
    }
    if (!loginDesc.last_login_at) {
      await qi.addColumn('tbl_talent_logins', 'last_login_at', {
        type: Sequelize.DATE,
        allowNull: true,
      });
    }
    await sequelize.query(`
      UPDATE tbl_talent_logins l
      JOIN tbl_talents t ON t.login_id = l.id
      SET l.talent_id = t.id
    `);
    const loginIndexes = await qi.showIndex('tbl_talent_logins');
    if (!loginIndexes.some((i) => i.name === 'uq_talent_logins_talent_id')) {
      await qi.addIndex('tbl_talent_logins', ['talent_id'], {
        name: 'uq_talent_logins_talent_id',
        unique: true,
      });
    }
    await qi.addConstraint('tbl_talent_logins', {
      fields: ['talent_id'],
      type: 'foreign key',
      name: 'fk_talent_logins_talent',
      references: { table: 'tbl_talents', field: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });

    for (const col of ['talent_code', 'login_id', 'first_name', 'last_name', 'phone_number', 'guardian_first_name', 'guardian_last_name']) {
      if (talentDesc[col]) {
        // eslint-disable-next-line no-await-in-loop
        await qi.removeColumn('tbl_talents', col);
      }
    }
  },
};
