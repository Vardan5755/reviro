"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.bulkInsert("customers", [
            {
                customer_id: uuidv4(),
                google_id: null,
                first_name: "John",
                last_name: "Doe",
                email: "john.doe@example.com",
                password: "password123",
                status: "active",
                profile_picture: null,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_id: uuidv4(),
                google_id: null,
                first_name: "Jane",
                last_name: "Smith",
                email: "jane.smith@example.com",
                password: "password123",
                status: "active",
                profile_picture: null,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("customers", null, {});
    }
};
