'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('tbl_messages', 'sender_type', {
      type: Sequelize.ENUM('agent', 'talent', 'admin'),
      allowNull: false,
      defaultValue: 'agent',
    });
    await queryInterface.changeColumn('tbl_messages', 'receiver_type', {
      type: Sequelize.ENUM('agent', 'talent', 'admin'),
      allowNull: false,
      defaultValue: 'talent',
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('tbl_messages', 'sender_type', {
      type: Sequelize.ENUM('agent', 'talent'),
      allowNull: false,
      defaultValue: 'agent',
    });
    await queryInterface.changeColumn('tbl_messages', 'receiver_type', {
      type: Sequelize.ENUM('agent', 'talent'),
      allowNull: false,
      defaultValue: 'talent',
    });
  },
};
