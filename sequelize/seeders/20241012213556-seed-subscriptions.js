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
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");

        const customerRows = customers[0];
        const companyRows = companies[0];

        const existing = await queryInterface.sequelize.query("SELECT company_id FROM subscriptions;");
        const existingIds = existing[0].map((row) => row.company_id);

        const subscriptions = [
            {
                subscription_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                company_id: companyRows[0].company_id,
                trial_duration: 2,
                duration: 3,
                start_date: Date.now() + 10 * 24 * 60 * 60 * 1000,
                licence_fee: 49.9,
                currency: "eur",
                price_id: "price_1QEWbkEnVgHngFo4fmcf56w5",
                social_contribution_fee: "200",
                licence_billing_cycle: "monthly",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                subscription_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                company_id: companyRows[1].company_id,
                trial_duration: 5,
                duration: 6,
                start_date: Date.now() + 10 * 24 * 60 * 60 * 1000,
                licence_fee: 59.9,
                currency: "eur",
                price_id: "price_1PslAwEnVgHngFo4boijaEfN",
                social_contribution_fee: "100",
                licence_billing_cycle: "monthly",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter(entity => !existingIds.includes(entity.company_id));

        if (subscriptions.length > 0)
        {
            await queryInterface.bulkInsert("subscriptions", subscriptions);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("subscriptions", null, {});
    }
};
