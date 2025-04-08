"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        // const partners = await queryInterface.sequelize.query("SELECT partner_id FROM partners;");
        // const partnerRows = partners[0];
        //
        // await queryInterface.bulkInsert("orders", [
        //     {
        //         order_id: uuidv4(),
        //         partner_id: partnerRows[0].partner_id,
        //         status: "ORDER_CREATED",
        //         files_path: "/uploads/file1.zip",
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     },
        //     {
        //         order_id: uuidv4(),
        //         partner_id: partnerRows[0].partner_id,
        //         status: "ORDER_SENT",
        //         files_path: "/uploads/file2.zip",
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     },
        //     {
        //         order_id: uuidv4(),
        //         partner_id: partnerRows[1].partner_id,
        //         status: "ORDER_RECEIVED",
        //         files_path: "/uploads/file3.zip",
        //         created_at: Date.now(),
        //         updated_at: Date.now()
        //     }
        // ]);
    },

    async down (queryInterface, Sequelize)
    {
        // await queryInterface.bulkDelete("orders", {});
    }
};
