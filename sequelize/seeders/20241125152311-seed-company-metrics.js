"use strict";
const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");
        const companyRows = companies[0];

        const existingMetrics = await queryInterface.sequelize.query("SELECT company_id FROM company_metrics;");
        const existingCompanyIds = existingMetrics[0].map((row) => row.company_id);

        const newMetrics = [
            {
                company_metrics_id: uuidv4(),
                company_id: companyRows[0].company_id,
                total_reviews: 1,
                total_good: 1,
                total_bad: 675,
                total_subscription_amount: 4343,
                total_trees: 43434,
                rating: 4.9,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_metrics_id: uuidv4(),
                company_id: companyRows[1].company_id,
                total_reviews: 2222,
                total_good: 2200,
                total_bad: 22,
                total_subscription_amount: 53434,
                total_trees: 434,
                rating: 3.5,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_metrics_id: uuidv4(),
                company_id: companyRows[2].company_id,
                total_reviews: 3333,
                total_good: 3300,
                total_bad: 33,
                total_subscription_amount: 4343,
                total_trees: 2000,
                rating: 2.4,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_metrics_id: uuidv4(),
                company_id: companyRows[4].company_id,
                total_reviews: 43443,
                total_good: 3300,
                total_bad: 3434,
                total_subscription_amount: 3400,
                total_trees: 100,
                rating: 2.4,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter((metric) => !existingCompanyIds.includes(metric.company_id));

        if (newMetrics.length > 0)
        {
            await queryInterface.bulkInsert("company_metrics", newMetrics);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("company_metrics", null, {});
    }
};
