"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");

        const companyRows = companies[0];
        const customerRows = customers[0];

        if (companyRows.length > 0 && customerRows.length > 0)
        {
            await queryInterface.bulkInsert("billing_info", [
                {
                    billing_info_id: uuidv4(),
                    company_id: companyRows[0].company_id,
                    customer_id: customerRows[0].customer_id,
                    billing_address: "123 Main St",
                    billing_street: "Main St",
                    billing_city: "Tech City",
                    billing_country: "USA",
                    billing_postal_code: "12345",
                    vat_number: "VAT123456789",
                    payment_method: "Credit Card",
                    tax_id: "TAX987654321",
                    created_at: Date.now(),
                    updated_at: Date.now()
                },
                {
                    billing_info_id: uuidv4(),
                    company_id: companyRows[1].company_id,
                    customer_id: customerRows[1].customer_id,
                    billing_address: "456 Business Rd",
                    billing_street: "Business Rd",
                    billing_city: "Startup Town",
                    billing_country: "USA",
                    billing_postal_code: "67890",
                    vat_number: "VAT987654321",
                    payment_method: "PayPal",
                    tax_id: null,
                    created_at: Date.now(),
                    updated_at: Date.now()
                }
            ]);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("billing_info", null, {});
    }
};
