"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");

        const customerRows = customers[0];

        await queryInterface.bulkInsert("companies", [
            {
                company_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                name: "Tech Corp",
                createdAt: Date.now(),
                updatedAt: Date.now()
            },
            {
                company_id: uuidv4(),
                customer_id: customerRows[1].customer_id,
                name: "Business Solutions Inc",
                createdAt: Date.now(),
                updatedAt: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("companies", null, {});
    }
};
