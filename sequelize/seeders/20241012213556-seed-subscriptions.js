"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");

        const customerRows = customers[0];
        const companyRows = companies[0];
        const locationRows = locations[0];

        const existing = await queryInterface.sequelize.query("SELECT location_id FROM subscriptions;");
        const existingIds = existing[0].map((row) => row.location_id);

        const subscriptions = [
            {
                subscription_id: uuidv4(),
                location_id: locationRows[0].location_id,
                customer_id: customerRows[0].customer_id,
                company_id: companyRows[0].company_id,
                trial_duration: 2,
                duration: "12 months",
                start_date: Date.now(),
                billing_start_date: Date.now() + 2592000000,
                licence_fee: 49.9,
                currency: "eur",
                price_id: "price_1QEWbkEnVgHngFo4fmcf56w5",
                social_contribution_fee: "200",
                licence_billing_cycle: "monthly",
                updated_at: Date.now()
            },
            {
                subscription_id: uuidv4(),
                location_id: locationRows[1].location_id,
                customer_id: customerRows[1].customer_id,
                company_id: companyRows[1].company_id,
                trial_duration: 5,
                duration: "6 months",
                start_date: Date.now(),
                billing_start_date: Date.now() + 2592000000,
                licence_fee: 59.9,
                currency: "eur",
                price_id: "price_1PslAwEnVgHngFo4boijaEfN",
                social_contribution_fee: "100",
                licence_billing_cycle: "monthly",
                updated_at: Date.now()
            },
            {
                subscription_id: uuidv4(),
                location_id: locationRows[2].location_id,
                customer_id: customerRows[1].customer_id,
                company_id: companyRows[2].company_id,
                trial_duration: 7,
                duration: "6 months",
                start_date: Date.now(),
                billing_start_date: Date.now() + 2592000000,
                licence_fee: 69.9,
                currency: "eur",
                price_id: "price_1PskcjEnVgHngFo4WV0M3Pfu",
                social_contribution_fee: "100",
                licence_billing_cycle: "monthly",
                updated_at: Date.now()
            },
            {
                subscription_id: uuidv4(),
                location_id: locationRows[4].location_id,
                company_id: companyRows[4].company_id,
                customer_id: customerRows[3].customer_id,
                trial_duration: 7,
                duration: "6 months",
                start_date: Date.now(),
                billing_start_date: Date.now() + 2592000000,
                licence_fee: 69.9,
                currency: "eur",
                price_id: "price_1PskcjEnVgHngFo4WV0M3Pfu",
                social_contribution_fee: "100",
                licence_billing_cycle: "monthly",
                updated_at: Date.now()
            }
        ].filter(entity => !existingIds.includes(entity.location_id));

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
