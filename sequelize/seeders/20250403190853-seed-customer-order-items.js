"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        // const customerOrders = await queryInterface.sequelize.query("SELECT customer_order_id FROM customer_orders;");
        // const customerOrderRows = customerOrders[0];
        //
        // const items = await queryInterface.sequelize.query("SELECT item_id FROM items;");
        // const itemRows = items[0];
        //
        // await queryInterface.bulkInsert("customer_order_items", [
        //     {
        //         customer_order_item_id: uuidv4(),
        //         customer_order_id: customerOrderRows[0].customer_order_id,
        //         order_quantity: 5,
        //         item_id: itemRows[0].item_id,
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     },
        //     {
        //         customer_order_item_id: uuidv4(),
        //         customer_order_id: customerOrderRows[1].customer_order_id,
        //         order_quantity: 10,
        //         item_id: itemRows[1].item_id,
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     }
        // ]);
    },

    async down (queryInterface, Sequelize)
    {
        // await queryInterface.bulkDelete("customer_order_items", null, {});
    }
};
