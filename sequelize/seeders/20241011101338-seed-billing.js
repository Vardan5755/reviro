"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");

        const companyRows = companies[0];
        const customerRows = customers[0];

        const existing = await queryInterface.sequelize.query("SELECT company_id FROM billings;");
        const existingIds = existing[0].map((row) => row.company_id);

        const billings = [
            {
                billing_id: uuidv4(),
                company_id: companyRows[0].company_id,
                customer_id: customerRows[0].customer_id,
                street: "Main St",
                city: "Tech City",
                country: "US",
                postcode: "12345",
                vat_number: "VAT123456789",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                billing_id: uuidv4(),
                company_id: companyRows[1].company_id,
                customer_id: customerRows[1].customer_id,
                street: "Business Rd",
                city: "Startup Town",
                country: "US",
                postcode: "67890",
                vat_number: "VAT987654321",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                billing_id: uuidv4(),
                company_id: companyRows[2].company_id,
                customer_id: customerRows[1].customer_id,
                street: "Business Rd 2222",
                city: "Startup Town 2222",
                country: "US",
                postcode: "222222",
                vat_number: "VAT98227654321",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                billing_id: uuidv4(),
                company_id: companyRows[4].company_id,
                customer_id: customerRows[3].customer_id,
                street: "Business Rd 2222",
                city: "Startup Town 2222",
                country: "US",
                postcode: "222222",
                vat_number: "VAT98227654321",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter(entity => !existingIds.includes(entity.company_id));

        if (billings.length > 0)
        {
            await queryInterface.bulkInsert("billings", billings);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("billings", null, {});
    }
};
