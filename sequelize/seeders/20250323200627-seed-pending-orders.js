"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.bulkInsert("pending_orders", [
            {
                pending_order_id: uuidv4(),
                order_quantity: 100,
                received_quantity: 0,
                status: "PENDING",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                pending_order_id: uuidv4(),
                order_quantity: 200,
                received_quantity: 0,
                status: "PENDING",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                pending_order_id: uuidv4(),
                order_quantity: 300,
                received_quantity: 0,
                status: "PENDING",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down (queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("pending_orders", {});
    }
};
