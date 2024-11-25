"use strict";
const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");
        const companyRows = companies[0];

        await queryInterface.bulkInsert("company_metrics", [
            {
                company_metrics_id: uuidv4(),
                company_id: companyRows[0].company_id,
                total_reviews: 1,
                total_good: 1,
                total_bad: 0,
                total_subscription_amount: 0,
                total_trees: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                company_metrics_id: uuidv4(),
                company_id: companyRows[1].company_id,
                total_reviews: 1,
                total_good: 0,
                total_bad: 1,
                total_subscription_amount: 0,
                total_trees: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("company_metrics", null, {});
    }
};
