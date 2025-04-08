"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        // const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        // const customerRows = customers[0];
        //
        // const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");
        // const companyRows = companies[0];
        //
        // const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");
        // const locationRows = locations[0];
        //
        // const partners = await queryInterface.sequelize.query("SELECT partner_id FROM partners;");
        // const partnerRows = partners[0];
        //
        // await queryInterface.bulkInsert("customer_orders", [
        //     {
        //         customer_order_id: uuidv4(),
        //         customer_id: customerRows[0].customer_id,
        //         company_id: companyRows[0].company_id,
        //         location_id: locationRows[0].location_id,
        //         partner_id: partnerRows[0].partner_id,
        //         status: "NEW",
        //         tracking_id: "1234567890",
        //         image: "/uploads/1234567890.png",
        //         priority: "7-14 days",
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     },
        //     {
        //         customer_order_id: uuidv4(),
        //         customer_id: customerRows[0].customer_id,
        //         company_id: companyRows[1].company_id,
        //         location_id: locationRows[2].location_id,
        //         partner_id: partnerRows[1].partner_id,
        //         status: "WAITING_FOR_SHIPPING",
        //         tracking_id: "0987654321",
        //         image: "/uploads/0987654321.png",
        //         priority: "1-7 days",
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     }
        // ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("customer_orders", null, {});
    }
};
