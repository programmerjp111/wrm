'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      CREATE TRIGGER prevent_duplicate_agent_email_insert
      BEFORE INSERT ON tbl_users
      FOR EACH ROW
      BEGIN
        IF NEW.type = 'agent'
          AND NEW.email IS NOT NULL
          AND TRIM(NEW.email) <> ''
          AND EXISTS (
            SELECT 1 FROM tbl_users
            WHERE type = 'agent'
              AND LOWER(TRIM(email)) = LOWER(TRIM(NEW.email))
          )
        THEN
          SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Duplicate agent email';
        END IF;
      END
    `);

    await queryInterface.sequelize.query(`
      CREATE TRIGGER prevent_duplicate_agent_email_update
      BEFORE UPDATE ON tbl_users
      FOR EACH ROW
      BEGIN
        IF NEW.type = 'agent'
          AND NEW.email IS NOT NULL
          AND TRIM(NEW.email) <> ''
          AND EXISTS (
            SELECT 1 FROM tbl_users
            WHERE type = 'agent'
              AND id <> NEW.id
              AND LOWER(TRIM(email)) = LOWER(TRIM(NEW.email))
          )
        THEN
          SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Duplicate agent email';
        END IF;
      END
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DROP TRIGGER IF EXISTS prevent_duplicate_agent_email_insert');
    await queryInterface.sequelize.query('DROP TRIGGER IF EXISTS prevent_duplicate_agent_email_update');
  },
};
