"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        const customerRows = customers[0];

        const existing = await queryInterface.sequelize.query("SELECT customer_id FROM companies;");
        const existingCustomerIds = existing[0].map((row) => row.customer_id);

        const companies = [
            {
                company_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                website: "https://techcorp.com",
                image: "bbb",
                nature_of_business: "Technology",
                size: "size1",
                name: "Tech Corp",
                stripe_id: "cus_RSnXpDBr2d3i98",
                source_of_client: "reviro",
                stripe_account: "reviro",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_id: uuidv4(),
                customer_id: customerRows[1].customer_id,
                website: "https://businesssolutions.com",
                image: "bbb",
                nature_of_business: "Business",
                size: "size2",
                name: "Business Solutions Inc",
                stripe_id: "cus_RSnXpDBr2d3i98",
                source_of_client: "reviro",
                stripe_account: "reviro",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_id: uuidv4(),
                customer_id: customerRows[1].customer_id,
                website: "https://businesssolutions22222.com",
                image: "bbb",
                nature_of_business: "Business22222",
                size: "size222222",
                name: "Business Solutions Inc 22222",
                stripe_id: "cus_RSnXpDBr2d3i98",
                source_of_client: "reviro",
                stripe_account: "reviro",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_id: uuidv4(),
                customer_id: customerRows[3].customer_id,
                website: "https://businesssolutions.com",
                image: "bbb",
                nature_of_business: "Business",
                size: "size2",
                name: "Business Solutions Inc",
                stripe_id: "cus_RSnXpDBr2d3i98",
                source_of_client: "reviro",
                stripe_account: "reviro",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_id: uuidv4(),
                customer_id: customerRows[3].customer_id,
                website: "https://businesssolutions22222.com",
                image: "bbb",
                nature_of_business: "Business22222",
                size: "size222222",
                name: "Business Solutions Inc 22222",
                stripe_id: "cus_RSnXpDBr2d3i98",
                source_of_client: "reviro",
                stripe_account: "reviro",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter((customer) => !existingCustomerIds.includes(customer.customer_id));

        if (companies.length > 0)
        {
            await queryInterface.bulkInsert("companies", companies);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("companies", null, {});
    }
};
