"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const existingItems = await queryInterface.sequelize.query("SELECT item_id FROM items;");
        const existingItemsIds = existingItems[0].map((row) => row.item_id);

        const items = [
            {
                item_id: uuidv4(),
                name: "Organic Honey",
                price_per_batch: 25.00,
                currency: "EUR",
                language: "de",
                batch_size: 5,
                status: "active",
                template: "/uploads/a6_24353.pdf",
                preview: "/uploads/a6_24353.jpg",
                description: "Pure organic honey from wildflowers.",
                min_order_quantity: 10,
                heroboard_url: "http://example.com/1",
                threshold_quantity: 5,
                created_at: 1710230400000,
                updated_at: 1710230400000
            },
            {
                item_id: uuidv4(),
                name: "Almond Butter",
                price_per_batch: 40.00,
                currency: "EUR",
                language: "de",
                batch_size: 10,
                status: "active",
                template: "/uploads/a6_2435efdgd3.pdf",
                preview: "/uploads/a6_2435efdgd3.jpg",
                description: "Smooth and natural almond butter.",
                heroboard_url: "http://example.com/2",
                min_order_quantity: 20,
                threshold_quantity: 10,
                created_at: 1710230500000,
                updated_at: 1710230500000
            },
            {
                item_id: uuidv4(),
                name: "Premium Olive Oil",
                price_per_batch: 60.00,
                currency: "EUR",
                language: "de",
                batch_size: 15,
                status: "inactive",
                template: "/uploads/a6_24343t35efdgd3.pdf",
                preview: "/uploads/a6_24343t35efdgd3.png",
                heroboard_url: "http://example.com/3",
                description: "Cold-pressed extra virgin olive oil.",
                min_order_quantity: 30,
                threshold_quantity: 15,
                created_at: 1710230600000,
                updated_at: 1710230600000
            }
        ].filter((item) => !existingItemsIds.includes(item.item_id));

        if (items.length > 0)
        {
            await queryInterface.bulkInsert("items", items);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("items", {});
    }
};
