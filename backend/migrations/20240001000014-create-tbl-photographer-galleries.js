'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tbl_photographer_galleries', {
      id: {
        type:          Sequelize.INTEGER.UNSIGNED,
        primaryKey:    true,
        autoIncrement: true,
        allowNull:     false,
      },
      photographer_id: {
        type:       Sequelize.INTEGER.UNSIGNED,
        allowNull:  false,
        references: { model: 'tbl_photographers', key: 'id' },
        onUpdate:   'CASCADE',
        onDelete:   'CASCADE',
      },
      image:     { type: Sequelize.STRING(500), allowNull: false },
      size:      { type: Sequelize.STRING,      allowNull: true },
      mime_type: { type: Sequelize.STRING,      allowNull: true },
      created_by:{ type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      created_at:{ type: Sequelize.DATE,        allowNull: false },
      updated_at:{ type: Sequelize.DATE,        allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tbl_photographer_galleries');
  },
};
