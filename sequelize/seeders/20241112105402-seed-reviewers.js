"use strict";
const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");

        const locationRows = locations[0];

        return queryInterface.bulkInsert("reviewers", [
            {
                reviewer_id: uuidv4(),
                google_id: "108059019103779694176",
                location_id: locationRows[0].location_id,
                password: "hashed_password_1",
                must_change_password: true,
                first_name: "John",
                last_name: "Doe",
                email: "john.doe@example.com",
                profile_picture: "https://example.com/profile/johndoe.jpg",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                reviewer_id: uuidv4(),
                google_id: "110920876854973748947",
                location_id: locationRows[1].location_id,
                password: "hashed_password_2",
                must_change_password: false,
                first_name: "Jane",
                last_name: "Doe",
                email: "jane.doe@example.com",
                profile_picture: "https://example.com/profile/janedoe.jpg",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        /**
         * Add commands to revert seed here.
         *
         * Example:
         * await queryInterface.bulkDelete('People', null, {});
         */
    }
};
