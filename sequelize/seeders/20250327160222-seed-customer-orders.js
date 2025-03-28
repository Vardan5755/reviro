"use strict";

const { v4: uuidv4 } = require("uuid");
/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        const customerRows = customers[0];

        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");
        const companyRows = companies[0];

        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");
        const locationRows = locations[0];

        const existing = await queryInterface.sequelize.query("SELECT customer_id FROM customer_orders;");
        const existingCustomerIds = existing[0].map((row) => row.customer_id);

        const customerOrders = [
            {
                customer_order_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                company_id: companyRows[0].company_id,
                location_id: locationRows[0].location_id,
                amount: "Business",
                status: "size2",
                priority: "Kingsley Inc",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                customer_order_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                company_id: companyRows[0].company_id,
                location_id: locationRows[0].location_id,
                amount: "Business2",
                status: "size3",
                priority: "Kingsley Inc2",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter((customer) => !existingCustomerIds.includes(customer.customer_id));

        if (customerOrders.length > 0)
        {
            await queryInterface.bulkInsert("customer_orders", customerOrders);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("customer_orders", null, {});
    }
};
