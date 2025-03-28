"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.createTable("batches", {
            batch_id:   {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            order_item_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            batch_number: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            qr_code_url: {
                type: Sequelize.STRING,
                allowNull: false
            },
            qr_code_path: {
                type: Sequelize.STRING,
                allowNull: false
            },
            created_at: {
                type: Sequelize.BIGINT,
                allowNull: false,
                defaultValue: Date.now()
            },
            updated_at: {
                type: Sequelize.BIGINT,
                allowNull: false,
                defaultValue: Date.now()
            }
        });
    },

    async down (queryInterface, Sequelize)
    {
        await queryInterface.dropTable("batches");
    }
};
