"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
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
                image: "bbb",
                address: "123 Tech Street, Silicon Valley",
                name: "Tech Street",
                heroboard_name: "Tech Street",
                place_id: "ChIJqTQzIehv5kcRaF3hD1SzX5A",
                stripe_subscription_id: "123",
                slug: "123-tech-street-silicon-valley",
                link: "https://maps.google.com/123-tech-street-silicon-valley",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_id: uuidv4(),
                company_id: companyRows[1].company_id,
                customer_id: customerRows[1].customer_id,
                image: "bbb",
                address: "456 Business Ave, New York",
                name: "Business Ave",
                heroboard_name: "Business Ave",
                place_id: "ChIJfVRJpmxv5kcRKRSzTg1U5i8",
                stripe_subscription_id: "123",
                slug: "456-business-ave-new-york",
                link: "https://maps.google.com/456-business-ave-new-york",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_id: uuidv4(),
                company_id: companyRows[1].company_id,
                customer_id: customerRows[1].customer_id,
                image: "bbb",
                address: "222 Business Ave, New York",
                name: "Business Ave 2",
                heroboard_name: "Business Ave 2",
                place_id: "ChIJs5ydyTiuEmsR0fRSlU0C7k0",
                stripe_subscription_id: "2222",
                slug: "222-business-ave-new-york",
                link: "https://maps.google.com/222-business-ave-new-york",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_id: uuidv4(),
                company_id: companyRows[2].company_id,
                customer_id: customerRows[2].customer_id,
                image: "bbb",
                address: "3333 Business Ave, New York",
                name: "Business Ave 3",
                heroboard_name: "Business Ave 3",
                place_id: "ChIJzwAKy8WxEmsRh-SqQrC5mnk",
                stripe_subscription_id: "33333",
                slug: "4444-business-ave-new-york",
                link: "https://maps.google.com/333-business-ave-new-york",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                location_id: uuidv4(),
                company_id: companyRows[4].company_id,
                customer_id: customerRows[3].customer_id,
                image: "bbb",
                address: "3333 Business Ave, New York",
                name: "Business Ave 4",
                heroboard_name: "Business Ave 4",
                place_id: "ChIJveJ6yhkd5kcRYOYQY8v4-lc",
                stripe_subscription_id: "33333",
                slug: "3333-business-ave-new-york",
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
