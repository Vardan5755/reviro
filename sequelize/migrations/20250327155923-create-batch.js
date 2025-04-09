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
                allowNull: false,
                references: {
                    model: "order_items",
                    key: "order_item_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            customer_order_id: {
                type: Sequelize.STRING
            },
            batch_number: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            qr_code_url: {
                type: Sequelize.STRING,
                unique: true,
                index: true,
                allowNull: false
            },
            qr_code_path: {
                type: Sequelize.STRING,
                allowNull: false
            },
            redirect_url: {
                type: Sequelize.STRING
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
