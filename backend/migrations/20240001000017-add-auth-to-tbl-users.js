'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('tbl_users', 'username', {
      type: Sequelize.STRING,
      allowNull: true,
      after: 'type',
    });
    await queryInterface.addColumn('tbl_users', 'password', {
      type: Sequelize.STRING,
      allowNull: true,
      after: 'username',
    });
    // seed admin credentials: admin / admin123
    const hash = await bcrypt.hash('admin123', 10);
    await queryInterface.bulkUpdate('tbl_users', { username: 'admin', password: hash }, { type: 'admin' });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('tbl_users', 'username');
    await queryInterface.removeColumn('tbl_users', 'password');
  },
};
