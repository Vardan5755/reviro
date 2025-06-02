"use strict";

const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        if (process.env.NODE_ENV === "production")
        {
            return;
        }

        const existingCustomers = await queryInterface.sequelize.query("SELECT email FROM customers;");
        const existingCustomerEmails = existingCustomers[0].map((row) => row.email);

        const customer_id = uuidv4();
        const newCustomers = [
            {
                customer_id: customer_id,
                customer_short_id: crypto.createHash("sha1").update(customer_id).digest("hex").substring(0, 3),
                first_name: "Ernest",
                last_name: "Chakhoyan",
                phone_number: "1234567834",
                customer_call_date: 1740588249000,
                onboarding_status: "PAYMENT_METHOD_ATTACHED",
                email: "ernest.chakhoyan@reviro.co",
                password: await bcrypt.hash("Pass123!", 10),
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
