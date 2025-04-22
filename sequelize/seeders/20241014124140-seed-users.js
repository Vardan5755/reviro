"use strict";

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcryptjs");

/** @type {import("sequelize-cli").Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        if (process.env.NODE_ENV === "production")
        {
            return;
        }

        const existingCustomers = await queryInterface.sequelize.query("SELECT email FROM users;");
        const existingEmails = existingCustomers[0].map((row) => row.email);

        const users = [
            {
                user_id: uuidv4(),
                password: await bcrypt.hash("user-password-123", 10),
                first_name: "John",
                last_name: "Doe",
                gender: "male",
                title: "Mr",
                phone_number: "1234567890",
                landline_number: "1234567890",
                email: "johndoe@example.com",
                is_active: true,
                is_editable: true,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                user_id: uuidv4(),
                password: await bcrypt.hash("user-password-1234", 10),
                first_name: "Jane",
                last_name: "Doe",
                gender: "female",
                title: "Ms",
                phone_number: "1234567890",
                landline_number: "1234567890",
                email: "janedoe@example.com",
                is_active: true,
                is_editable: true,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter((customer) => !existingEmails.includes(customer.email));

        if (users.length > 0)
        {
            await queryInterface.bulkInsert("users", users);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("users", null, {});
    }
};
