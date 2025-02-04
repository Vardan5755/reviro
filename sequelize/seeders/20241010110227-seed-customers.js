"use strict";

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const existingCustomers = await queryInterface.sequelize.query("SELECT email FROM customers;");
        const existingCustomerEmails = existingCustomers[0].map((row) => row.email);

        const newCustomers = [
            {
                customer_id: uuidv4(),
                first_name: "John",
                last_name: "Doe",
                phone_number: "1234567890",
                onboarding_status: "CREATED",
                image: "aaa",
                email: "john.doe@example.com",
                password: await bcrypt.hash("password123", 10),
                must_change_password: true,
                is_self_onboarded: true,
                profile_picture: null,
                gender: "male",
                title: "Mr",
                landline_number: "1234",
                source_of_client: "reviro",
                stripe_account: "reviro",
                responsible_sales_agent: "responsible_sales_agent",
                business_goals: ["business_goals"],
                lead_id: "lead_id",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_id: uuidv4(),
                first_name: "Jane",
                last_name: "Smith",
                phone_number: "1234567832",
                onboarding_status: "INACTIVE",
                image: "bbb",
                email: "jane.smith@example.com",
                password: await bcrypt.hash("password123", 10),
                must_change_password: false,
                is_self_onboarded: false,
                profile_picture: null,
                gender: "female",
                title: "Ms",
                landline_number: "123456",
                source_of_client: "reviro",
                stripe_account: "reviro",
                responsible_sales_agent: "responsible_sales_agent_2",
                business_goals: ["business_goals_2"],
                lead_id: "lead_id_2",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_id: uuidv4(),
                first_name: "Levon",
                last_name: "Safaryan",
                image: "bbb",
                phone_number: "1234567855",
                onboarding_status: "PAYMENT_METHOD_ATTACHED",
                email: "levon.safaryan@reviro.co",
                password: await bcrypt.hash("password1234", 10),
                must_change_password: false,
                is_self_onboarded: true,
                profile_picture: null,
                gender: "male",
                title: "Mr",
                landline_number: "123457",
                source_of_client: "reviro",
                stripe_account: "reviro",
                responsible_sales_agent: "responsible_sales_agent_3",
                business_goals: ["business_goals_3"],
                lead_id: "lead_id_3",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_id: uuidv4(),
                first_name: "Ernest",
                last_name: "Chakhoyan",
                image: "bbb",
                phone_number: "1234567834",
                onboarding_status: "PAYMENT_METHOD_ATTACHED",
                email: "ernest.chakhoyan@reviro.co",
                password: await bcrypt.hash("password1234", 10),
                must_change_password: false,
                is_self_onboarded: true,
                profile_picture: null,
                gender: "male",
                title: "Mr",
                landline_number: "123457",
                source_of_client: "reviro",
                stripe_account: "reviro",
                responsible_sales_agent: "responsible_sales_agent_4",
                business_goals: ["business_goals_4"],
                lead_id: "lead_id_4",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_id: uuidv4(),
                first_name: "Test",
                last_name: "Customer",
                image: "bbb",
                phone_number: "1234567834",
                onboarding_status: "PAYMENT_METHOD_ATTACHED",
                email: "test_customer@reviro.co",
                password: await bcrypt.hash("12345678", 10),
                must_change_password: false,
                is_self_onboarded: true,
                profile_picture: null,
                gender: "male",
                title: "Mr",
                landline_number: "123457",
                source_of_client: "reviro",
                stripe_account: "reviro",
                responsible_sales_agent: "responsible_sales_agent_4",
                business_goals: ["business_goals_4"],
                lead_id: "lead_id_4",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter((customer) => !existingCustomerEmails.includes(customer.email));

        if (newCustomers.length > 0)
        {
            await queryInterface.bulkInsert("customers", newCustomers);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("customers", null, {});
    }
};
