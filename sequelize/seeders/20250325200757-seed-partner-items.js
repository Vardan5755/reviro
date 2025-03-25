"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        const partners = await queryInterface.sequelize.query("SELECT partner_id FROM partners;");
        const partnerRows = partners[0];

        const items = await queryInterface.sequelize.query("SELECT item_id FROM items;");
        const itemRows = items[0];

        await queryInterface.bulkInsert("partner_items", [
            {
                partner_item_id: uuidv4(),
                item_id: itemRows[0].item_id,
                partner_id: partnerRows[0].partner_id,
                current_stock: 100
            },
            {
                partner_item_id: uuidv4(),
                item_id: itemRows[0].item_id,
                partner_id: partnerRows[1].partner_id,
                current_stock: 20
            },
            {
                partner_item_id: uuidv4(),
                item_id: itemRows[1].item_id,
                partner_id: partnerRows[2].partner_id,
                current_stock: 60
            }
        ]);
    },

    async down (queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("partner_items", {});
    }
};
