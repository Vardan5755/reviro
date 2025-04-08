"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        // const orders = await queryInterface.sequelize.query("SELECT order_id FROM orders;");
        // const orderRows = orders[0];
        //
        // const items = await queryInterface.sequelize.query("SELECT item_id FROM items;");
        // const itemRows = items[0];
        //
        // await queryInterface.bulkInsert("order_items", [
        //     {
        //         order_item_id: uuidv4(),
        //         order_id: orderRows[0].order_id,
        //         item_id: itemRows[0].item_id,
        //         order_quantity: 20,
        //         received_quantity: 0,
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     },
        //     {
        //         order_item_id: uuidv4(),
        //         order_id: orderRows[1].order_id,
        //         item_id: itemRows[1].item_id,
        //         order_quantity: 30,
        //         received_quantity: 10,
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     },
        //     {
        //         order_item_id: uuidv4(),
        //         order_id: orderRows[2].order_id,
        //         item_id: itemRows[1].item_id,
        //         order_quantity: 50,
        //         received_quantity: 40,
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     }
        // ]);
    },

    async down (queryInterface, Sequelize)
    {
        // await queryInterface.bulkDelete("order_items", null, {});
    }
};
