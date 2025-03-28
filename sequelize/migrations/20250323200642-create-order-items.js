"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.createTable("order_items", {
            order_item_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            order_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "orders",
                    key: "order_id"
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
            received_quantity: {
                type: Sequelize.BIGINT,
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
        await queryInterface.dropTable("order_items");
    }
};
