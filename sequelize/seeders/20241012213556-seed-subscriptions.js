"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");

        const customerRows = customers[0];

        await queryInterface.bulkInsert("subscriptions", [
            {
                subscription_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                subscription_duration: "12 months",
                subscription_start_date: Date.now(),
                subscription_billing_start_date: Date.now() + 2592000000,
                licence_fee: "1000",
                social_contribution_fee: "200",
                licence_billing_cycle: "monthly",
                updated_at: Date.now()
            },
            {
                subscription_id: uuidv4(),
                customer_id: customerRows[1].customer_id,
                subscription_duration: "6 months",
                subscription_start_date: Date.now(),
                subscription_billing_start_date: Date.now() + 2592000000,
                licence_fee: "500",
                social_contribution_fee: "100",
                licence_billing_cycle: "monthly",
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("subscriptions", null, {});
    }
};
