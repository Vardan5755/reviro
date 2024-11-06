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
                website: "https://techcorp.com",
                image_url: "https://techcorp.com/logo.png",
                nature_of_business: "Technology",
                size: "size1",
                name: "Tech Corp",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_id: uuidv4(),
                customer_id: customerRows[1].customer_id,
                website: "https://businesssolutions.com",
                image_url: "https://businesssolutions.com/logo.png",
                nature_of_business: "Business",
                size: "size2",
                name: "Business Solutions Inc",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("companies", null, {});
    }
};
