"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");

        const locationRows = locations[0];

        await queryInterface.bulkInsert("subscriptions", [
            {
                subscription_id: uuidv4(),
                location_id: locationRows[0].location_id,
                subscription_trial_duration: Date.now() + 2592000000,
                subscription_duration: "12 months",
                subscription_start_date: Date.now(),
                subscription_billing_start_date: Date.now() + 2592000000,
                licence_fee: 1000,
                social_contribution_fee: "200",
                licence_billing_cycle: "monthly",
                updated_at: Date.now()
            },
            {
                subscription_id: uuidv4(),
                location_id: locationRows[1].location_id,
                subscription_trial_duration: Date.now() + 2592000000,
                subscription_duration: "6 months",
                subscription_start_date: Date.now(),
                subscription_billing_start_date: Date.now() + 2592000000,
                licence_fee: 500,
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
