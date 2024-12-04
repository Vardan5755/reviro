"use strict";
const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        const customerRows = customers[0];

        const existingMetrics = await queryInterface.sequelize.query("SELECT customer_id FROM customer_metrics;");
        const existingCustomerIds = existingMetrics[0].map((row) => row.customer_id);

        const newMetrics = [
            {
                customer_metrics_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                total_reviews: 1,
                total_good: 1,
                total_bad: 0,
                total_subscription_amount: 4343,
                total_trees: 1,
                rating: 4.9,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_metrics_id: uuidv4(),
                customer_id: customerRows[1].customer_id,
                total_reviews: 1,
                total_good: 1,
                total_bad: 0,
                total_subscription_amount: 53434,
                total_trees: 1,
                rating: 3.5,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_metrics_id: uuidv4(),
                customer_id: customerRows[2].customer_id,
                total_reviews: 1,
                total_good: 0,
                total_bad: 1,
                total_subscription_amount: 4343,
                total_trees: 1,
                rating: 2.4,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_metrics_id: uuidv4(),
                customer_id: customerRows[3].customer_id,
                total_reviews: 1,
                total_good: 0,
                total_bad: 1,
                total_subscription_amount: 3400,
                total_trees: 1,
                rating: 2.7,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter((metric) => !existingCustomerIds.includes(metric.customer_id));

        if (newMetrics.length > 0)
        {
            await queryInterface.bulkInsert("customer_metrics", newMetrics);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("customer_metrics", null, {});
    }
};
