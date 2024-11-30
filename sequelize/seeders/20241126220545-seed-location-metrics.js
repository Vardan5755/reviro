"use strict";
const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");
        const locationRows = locations[0];

        const existingMetrics = await queryInterface.sequelize.query("SELECT location_id FROM location_metrics;");
        const existingCompanyIds = existingMetrics[0].map((row) => row.location_id);

        const newMetrics = [
            {
                location_metrics_id: uuidv4(),
                location_id: locationRows[0].location_id,
                total_reviews: 1,
                total_good: 1,
                total_bad: 0,
                rating: 5,
                total_trees: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_metrics_id: uuidv4(),
                location_id: locationRows[1].location_id,
                total_reviews: 2222,
                total_good: 2200,
                total_bad: 22,
                rating: 3.9,
                total_trees: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_metrics_id: uuidv4(),
                location_id: locationRows[2].location_id,
                total_reviews: 3333,
                total_good: 3300,
                total_bad: 33,
                rating: 4.7,
                total_trees: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_metrics_id: uuidv4(),
                location_id: locationRows[3].location_id,
                total_reviews: 5555,
                total_good: 5500,
                total_bad: 55,
                rating: 4.4,
                total_trees: 23,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_metrics_id: uuidv4(),
                location_id: locationRows[4].location_id,
                total_reviews: 5555,
                total_good: 55500,
                total_bad: 55,
                rating: 4.4,
                total_trees: 23,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter((metric) => !existingCompanyIds.includes(metric.location_id));

        if (newMetrics.length > 0)
        {
            await queryInterface.bulkInsert("location_metrics", newMetrics);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("location_metrics", null, {});
    }
};
