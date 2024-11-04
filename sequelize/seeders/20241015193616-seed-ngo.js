"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const users = await queryInterface.sequelize.query("SELECT user_id FROM users;");
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");

        const locationRows = locations[0];
        const companiesRows = companies[0];
        const userRows = users[0];

        await queryInterface.bulkInsert("ngos", [
            {
                ngo_id: uuidv4(),
                user_id: userRows[0].user_id,
                location_id: locationRows[0].location_id,
                company_id: companiesRows[0].company_id,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                ngo_id: uuidv4(),
                user_id: userRows[1].user_id,
                location_id: locationRows[1].location_id,
                company_id: companiesRows[1].company_id,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("ngos", null, {});
    }
};
