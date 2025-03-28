"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.createTable("pending_order_items", {
            pending_order_item_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            pending_order_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "pending_orders",
                    key: "pending_order_id"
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
        await queryInterface.dropTable("pending_order_items");
    }
};
