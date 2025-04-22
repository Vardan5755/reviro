"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        if (process.env.NODE_ENV === "production")
        {
            return;
        }

        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        const customerRows = customers[0];

        const existing = await queryInterface.sequelize.query("SELECT customer_id FROM companies;");
        const existingCustomerIds = existing[0].map((row) => row.customer_id);

        const companies = [
            {
                company_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                website: "https://businesssolutions.com",
                nature_of_business: "Business",
                size: "size2",
                name: "Kingsley Inc",
                stripe_account: "reviro",
                stripe_customer_id: "cus_RkXoTUd8e8xBDf",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                website: "https://businesssolutions22222.com",
                nature_of_business: "Business",
                size: "size",
                name: "Business Solutions Inc",
                stripe_account: "reviro",
                stripe_customer_id: "cus_RkXoTUd8e8xBDf",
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
