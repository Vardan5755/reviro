"use strict";
const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");
        const locationRows = locations[0];

        await queryInterface.bulkInsert("location_metrics", [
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
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("location_metrics", null, {});
    }
};
