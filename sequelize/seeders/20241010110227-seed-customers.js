"use strict";

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.bulkInsert("customers", [
            {
                customer_id: uuidv4(),
                stripe_id: "123",
                first_name: "John",
                last_name: "Doe",
                email: "john.doe@example.com",
                password: await bcrypt.hash("password123", 10),
                must_change_password: true,
                is_active: true,
                profile_picture: null,
                gender: "male",
                landing_number: 1234,
                source_of_client: "source_of_client",
                responsible_sales_agent: "responsible_sales_agent",
                business_goals: "business_goals",
                lead_id: "lead_id",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_id: uuidv4(),
                stripe_id: "123",
                first_name: "Jane",
                last_name: "Smith",
                email: "jane.smith@example.com",
                password: await bcrypt.hash("password123", 10),
                must_change_password: false,
                is_active: false,
                profile_picture: null,
                gender: "female",
                landing_number: 123456,
                source_of_client: "source_of_client_2",
                responsible_sales_agent: "responsible_sales_agent_2",
                business_goals: "business_goals_2",
                lead_id: "lead_id_2",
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
