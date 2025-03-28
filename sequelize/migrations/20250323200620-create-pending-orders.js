"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.createTable("pending_orders", {
            pending_order_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            order_quantity: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            received_quantity: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            status: {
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
        await queryInterface.dropTable("pending_orders");
    }
};
