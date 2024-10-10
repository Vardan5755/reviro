"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");

        const companyRows = companies[0];

        await queryInterface.bulkInsert("locations", [
            {
                location_id: uuidv4(),
                company_id: companyRows[0].company_id,
                address: "123 Tech Street, Silicon Valley",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_id: uuidv4(),
                company_id: companyRows[1].company_id,
                address: "456 Business Ave, New York",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("locations", null, {});
    }
};
