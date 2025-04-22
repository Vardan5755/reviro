"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        if (process.env.NODE_ENV === "production")
        {
            return;
        }

        const reviewers = await queryInterface.sequelize.query("SELECT reviewer_id FROM reviewers;");
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");

        const locationRows = locations[0];
        const companiesRows = companies[0];
        const reviewerRows = reviewers[0];

        const existingCustomers = await queryInterface.sequelize.query("SELECT reviewer_id FROM ngos;");
        const existingIds = existingCustomers[0].map((row) => row.reviewer_id);

        const ngos = [
            {
                ngo_id: uuidv4(),
                reviewer_id: reviewerRows[0].reviewer_id,
                location_id: locationRows[0].location_id,
                company_id: companiesRows[0].company_id,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                ngo_id: uuidv4(),
                reviewer_id: reviewerRows[1].reviewer_id,
                location_id: locationRows[1].location_id,
                company_id: companiesRows[1].company_id,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter(entity => !existingIds.includes(entity.reviewer_id));

        if (ngos.length > 0)
        {
            await queryInterface.bulkInsert("ngos", ngos);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("ngos", null, {});
    }
};
