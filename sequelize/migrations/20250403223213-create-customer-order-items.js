"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.createTable("customer_order_items", {
            customer_order_item_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            customer_order_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "customer_orders",
                    key: "customer_order_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            item_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "items",
                    key: "item_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            order_quantity: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            batch_quantity: {
                type: Sequelize.BIGINT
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
        await queryInterface.dropTable("customer_order_items");
    }
};
