"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const regions = await queryInterface.sequelize.query("SELECT region_id FROM regions;");
        const regionRows = regions[0];

        await queryInterface.bulkInsert("partners", [
            {
                partner_id: uuidv4(),
                region_id: regionRows[0].region_id,
                name: "Partner 1",
                status: "Active",
                type: "Partner",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                partner_id: uuidv4(),
                region_id: regionRows[1].region_id,
                name: "Partner 2",
                status: "Active",
                type: "Partner",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("partners", null, {});
    }
};
