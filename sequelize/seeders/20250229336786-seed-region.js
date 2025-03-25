"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.bulkInsert("regions", [
            {
                region_id: uuidv4(),
                iso: "DE",
                name: "Germany",
                currency_code: "EUR",
                currency_name: "Euro",
                phone: "+49",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                region_id: uuidv4(),
                iso: "AT",
                name: "Austria",
                currency_code: "EUR",
                currency_name: "Euro",
                phone: "+43",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                region_id: uuidv4(),
                iso: "CH",
                name: "Switzerland",
                currency_code: "CHF",
                currency_name: "Swiss Franc",
                phone: "+41",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                region_id: uuidv4(),
                iso: "ES",
                name: "Spain",
                currency_code: "EUR",
                currency_name: "Euro",
                phone: "+34",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                region_id: uuidv4(),
                iso: "CY",
                name: "Cyprus",
                currency_code: "EUR",
                currency_name: "Euro",
                phone: "+357",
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
