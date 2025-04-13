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
                partner_id: "internal-admin-partner-id",
                region_id: null,
                name: "Internal Admin Warehouse",
                status: "active",
                type: "admin",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                partner_id: uuidv4(),
                region_id: regionRows[0].region_id,
                name: "Partner 1",
                status: "active",
                type: "warehouse",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                partner_id: uuidv4(),
                region_id: regionRows[1].region_id,
                name: "Partner 2",
                status: "active",
                type: "warehouse",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                partner_id: uuidv4(),
                region_id: regionRows[2].region_id,
                name: "Partner 3",
                status: "active",
                type: "warehouse",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                partner_id: uuidv4(),
                region_id: regionRows[3].region_id,
                name: "Partner 4",
                status: "active",
                type: "warehouse",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                partner_id: uuidv4(),
                region_id: regionRows[4].region_id,
                name: "Partner 5",
                status: "active",
                type: "warehouse",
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
