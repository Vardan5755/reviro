"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");

        const companyRows = companies[0];

        await queryInterface.bulkInsert("locations", [
            {
                location_id: uuidv4(),
                company_id: companyRows[0].company_id,
                image: Buffer.alloc(10, "aaa"),
                address: "123 Tech Street, Silicon Valley",
                place_id: "ChIJ1T-IlZiAhYAR5m-Mps4qLFk",
                stripe_subscription_id: "123",
                slug: "123-tech-street-silicon-valley",
                link: "https://maps.google.com/123-tech-street-silicon-valley",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_id: uuidv4(),
                company_id: companyRows[1].company_id,
                image: Buffer.alloc(10, "aaa"),
                address: "456 Business Ave, New York",
                place_id: "ChIJZ9s5SJeAhYARIX3Fxl6oj6c",
                stripe_subscription_id: "123",
                slug: "456-business-ave-new-york",
                link: "https://maps.google.com/456-business-ave-new-york",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_id: uuidv4(),
                company_id: companyRows[2].company_id,
                image: Buffer.alloc(10, "aaa"),
                address: "222 Business Ave, New York",
                place_id: "CehIJZ9s5SJeAhYARIX3Fxl6oj6c",
                stripe_subscription_id: "2222",
                slug: "222-business-ave-new-york",
                link: "https://maps.google.com/222-business-ave-new-york",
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
