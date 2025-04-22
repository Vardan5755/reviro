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

        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");

        const customerRows = customers[0];
        const companyRows = companies[0];

        const existing = await queryInterface.sequelize.query("SELECT place_id FROM locations;");
        const existingIds = existing[0].map((row) => row.place_id);

        const locations = [
            {
                location_id: uuidv4(),
                company_id: companyRows[0].company_id,
                customer_id: customerRows[0].customer_id,
                address: "Business Ave 2, New York",
                name: "Business Ave 2",
                heroboard_name: "Business Ave 2",
                place_id: "ChIJAeU2s_e9akARWFfKOP9o3-k",
                slug: "222-business-ave-new-york",
                link: "https://maps.google.com/222-business-ave-new-york",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_id: uuidv4(),
                company_id: companyRows[0].company_id,
                customer_id: customerRows[0].customer_id,
                address: "Kingsley Business Ave, New York",
                name: "Kingsley Business Ave",
                heroboard_name: "kingsley",
                place_id: "ChIJEbLVSsa9akARu5vtbKVK6kM",
                slug: "kingsley-business-ave-new-york",
                link: "https://maps.google.com/333-business-ave-new-york",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_id: uuidv4(),
                company_id: companyRows[1].company_id,
                customer_id: customerRows[0].customer_id,
                image: "bbb",
                address: "Business Ave, New York",
                name: "Business Ave",
                heroboard_name: "business",
                place_id: "ChIJa9a_q0m9akAR1CXbGpVtWFw",
                slug: "business-ave-new-york",
                link: "https://maps.google.com/333-business-ave-new-york",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter((entity) => !existingIds.includes(entity.place_id));

        if (locations.length > 0)
        {
            await queryInterface.bulkInsert("locations", locations);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("locations", null, {});
    }
};
