"use strict";
const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        if (process.env.NODE_ENV === "production")
        {
            return;
        }

        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");
        const locationRows = locations[0];

        const existingCustomers = await queryInterface.sequelize.query("SELECT email FROM reviewers;");

        const existingEmails = existingCustomers[0].map((row) => row.email);

        const reviewers = [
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
        ].filter(entity => !existingEmails.includes(entity.email));

        if (reviewers.length > 0)
        {
            await queryInterface.bulkInsert("reviewers", reviewers);
        }
    },

    async down(queryInterface, Sequelize)
    {
        return queryInterface.bulkDelete("reviewers", null, {});
    }
};
