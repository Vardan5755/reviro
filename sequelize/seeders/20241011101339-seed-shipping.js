"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");

        const companyRows = companies[0];
        const customerRows = customers[0];
        const locationsRow = locations[0];

        const existing = await queryInterface.sequelize.query("SELECT location_id FROM shippings;");
        const existingIds = existing[0].map((row) => row.location_id);

        const shippings = [
            {
                shipping_id: uuidv4(),
                location_id: locationsRow[0].location_id,
                company_id: companyRows[0].company_id,
                customer_id: customerRows[0].customer_id,
                street: "Main St",
                city: "Tech City",
                country: "US",
                postcode: "12345",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                shipping_id: uuidv4(),
                location_id: locationsRow[1].location_id,
                company_id: companyRows[1].company_id,
                customer_id: customerRows[1].customer_id,
                street: "Business Rd",
                city: "Startup Town",
                country: "US",
                postcode: "67890",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                shipping_id: uuidv4(),
                location_id: locationsRow[2].location_id,
                company_id: companyRows[2].company_id,
                customer_id: customerRows[1].customer_id,
                street: "Business Rd 2222",
                city: "Startup Town 2222",
                country: "US",
                postcode: "22222",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                shipping_id: uuidv4(),
                location_id: locationsRow[4].location_id,
                company_id: companyRows[4].company_id,
                customer_id: customerRows[3].customer_id,
                street: "Business Rd 2222",
                city: "Startup Town 2222",
                country: "US",
                postcode: "22222",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter(entity => !existingIds.includes(entity.location_id));

        if (shippings.length > 0)
        {
            await queryInterface.bulkInsert("shippings", shippings);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("shippings", null, {});
    }
};
