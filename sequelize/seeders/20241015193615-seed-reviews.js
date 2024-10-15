"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const users = await queryInterface.sequelize.query("SELECT user_id FROM users;");
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");

        const locationRows = locations[0];
        const userRows = users[0];

        await queryInterface.bulkInsert("reviews", [
            {
                review_id: uuidv4(),
                user_id: userRows[0].user_id,
                location_id: locationRows[0].location_id,
                comment: "Great service and fast delivery!",
                is_paid: true,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                review_id: uuidv4(),
                user_id: userRows[1].user_id,
                location_id: locationRows[1].location_id,
                comment: "Good food, but delivery was late.",
                is_paid: false,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("reviews", null, {});
    }
};
