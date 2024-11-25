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

        if (companyRows.length > 0 && customerRows.length > 0)
        {
            await queryInterface.bulkInsert("billings", [
                {
                    billing_id: uuidv4(),
                    company_id: companyRows[0].company_id,
                    customer_id: customerRows[0].customer_id,
                    address: "123 Main St",
                    street: "Main St",
                    city: "Tech City",
                    country_code: "US",
                    postcode: "12345",
                    vat_number: "VAT123456789",
                    payment_method: "Credit Card",
                    created_at: Date.now(),
                    updated_at: Date.now()
                },
                {
                    billing_id: uuidv4(),
                    company_id: companyRows[1].company_id,
                    customer_id: customerRows[1].customer_id,
                    address: "456 Business Rd",
                    street: "Business Rd",
                    city: "Startup Town",
                    country_code: "US",
                    postcode: "67890",
                    vat_number: "VAT987654321",
                    payment_method: "PayPal",
                    created_at: Date.now(),
                    updated_at: Date.now()
                }
            ]);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("billings", null, {});
    }
};
