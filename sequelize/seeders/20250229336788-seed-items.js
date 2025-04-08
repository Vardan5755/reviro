"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        // const existingItems = await queryInterface.sequelize.query("SELECT item_id FROM items;");
        // const existingItemsIds = existingItems[0].map((row) => row.item_id);
        //
        // const items = [
        //     {
        //         item_id: uuidv4(),
        //         name: "A3 Poster",
        //         price_per_batch: 33.3,
        //         currency: "EUR",
        //         language: "de",
        //         batch_size: 3,
        //         status: "active",
        //         template: "/uploads/a6.pdf",
        //         preview: "/uploads/a6.jpg",
        //         description: "Pure organic honey from wildflowers.",
        //         min_order_quantity: 10,
        //         heroboard_url: "https://api.meetchain.io/a3",
        //         threshold_quantity: 5,
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     },
        //     {
        //         item_id: uuidv4(),
        //         name: "A6 Flyer",
        //         price_per_batch: 33.3,
        //         currency: "EUR",
        //         language: "de",
        //         batch_size: 5,
        //         status: "active",
        //         template: "/uploads/a4.pdf",
        //         preview: "/uploads/a4.jpg",
        //         description: "Smooth and natural almond butter.",
        //         heroboard_url: "https://api.meetchain.io/a6",
        //         min_order_quantity: 10,
        //         threshold_quantity: 2,
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     },
        //     {
        //         item_id: uuidv4(),
        //         name: "Businesscards",
        //         price_per_batch: 33.3,
        //         currency: "EUR",
        //         language: "de",
        //         batch_size: 100,
        //         status: "inactive",
        //         template: "/uploads/a3.pdf",
        //         preview: "/uploads/a3.png",
        //         heroboard_url: "https://api.meetchain.io/businesscard",
        //         description: "Cold-pressed extra virgin olive oil.",
        //         min_order_quantity: 10,
        //         threshold_quantity: 2,
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     }
        // ].filter((item) => !existingItemsIds.includes(item.item_id));
        //
        // if (items.length > 0)
        // {
        //     await queryInterface.bulkInsert("items", items);
        // }
    },

    async down(queryInterface, Sequelize)
    {
        // await queryInterface.bulkDelete("items", {});
    }
};
