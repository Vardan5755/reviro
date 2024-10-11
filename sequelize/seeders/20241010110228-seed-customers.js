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
                google_id: null,
                first_name: "Jane",
                last_name: "Smith",
                email: "jane.smith@example.com",
                password: "password123",
                status: "active",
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
