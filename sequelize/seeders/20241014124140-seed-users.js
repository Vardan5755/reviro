"use strict";

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");

/** @type {import("sequelize-cli").Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");

        const locationRows = locations[0];

        await queryInterface.bulkInsert("users", [
            {
                user_id: uuidv4(),
                location_id: locationRows[0].location_id,
                password: await bcrypt.hash("user-password-123", 10),
                first_name: "John",
                last_name: "Doe",
                email: "johndoe@example.com",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                user_id: uuidv4(),
                location_id: locationRows[0].location_id,
                password: await bcrypt.hash("user-password-1234", 10),
                first_name: "Jane",
                last_name: "Doe",
                email: "janedoe@example.com",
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
