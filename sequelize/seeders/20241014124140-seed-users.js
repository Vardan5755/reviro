"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");

        const locationRows = locations[0];

        await queryInterface.bulkInsert("users", [
            {
                user_id: uuidv4(),
                google_id: "1234567890",
                location_id: locationRows[0].location_id,
                first_name: "John",
                last_name: "Doe",
                email: "johndoe@example.com",
                profile_picture: "https://example.com/profile/john_doe.jpg",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                user_id: uuidv4(),
                google_id: "2221234567890",
                location_id: locationRows[0].location_id,
                first_name: "Jane",
                last_name: "Doe",
                email: "janedoe@example.com",
                profile_picture: null,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("users", null, {});
    }
};
