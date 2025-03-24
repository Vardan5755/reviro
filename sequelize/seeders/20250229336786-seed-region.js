"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.bulkInsert("regions", [
            {
                region_id: uuidv4(),
                iso: "US",
                name: "Region 1",
                currency_code: "USD",
                currency_name: "US Dollar",
                phone: "+1",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                region_id: uuidv4(),
                iso: "EU",
                name: "Region 2",
                currency_code: "EUR",
                currency_name: "Euro",
                phone: "+2",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down (queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("regions", null, {});
    }
};
