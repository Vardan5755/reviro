"use strict";

const { v4: uuidv4 } = require("uuid");
const crypto = require("crypto");
const { length } = require("express-session");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const reviewers = await queryInterface.sequelize.query("SELECT reviewer_id FROM reviewers;");
        const locations = await queryInterface.sequelize.query("SELECT location_id FROM locations;");
        const companies = await queryInterface.sequelize.query("SELECT company_id FROM companies;");

        const locationRows = locations[0];
        const reviewerRows = reviewers[0];
        const companyRows = companies[0];

        const existingCustomers = await queryInterface.sequelize.query("SELECT review_hash FROM reviews;");
        const existingHashes = existingCustomers[0].map((row) => row.review_hash);

        const reviews = [
            {
                review_id: uuidv4(),
                reviewer_id: reviewerRows[0].reviewer_id,
                location_id: locationRows[0].location_id,
                company_id: companyRows[0].company_id,
                text: "Great service and fast delivery!",
                first_name: "John",
                last_name: "John",
                author_url: "https://example.com",
                certificate: "https://example.com/certificate",
                review_hash: crypto.createHash("sha256").update(`John Doe-https://example.com-${Date.now()}-Great service and fast delivery!`).digest("hex"),
                rating: 5,
                time: Date.now(),
                sentiment: "good",
                source: "google",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                review_id: uuidv4(),
                reviewer_id: reviewerRows[1].reviewer_id,
                location_id: locationRows[1].location_id,
                company_id: companyRows[1].company_id,
                text: "Good food, but delivery was late.",
                first_name: "Jane",
                last_name: "Doe",
                author_url: "https://example2.com",
                certificate: "https://example.com/certificate",
                review_hash: crypto.createHash("sha256").update(`Jane Doe-https://example2.com-${Date.now()}-Good food, but delivery was late.`).digest("hex"),
                time: Date.now(),
                rating: 4.7,
                sentiment: "bad",
                source: "reviro",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                review_id: uuidv4(),
                reviewer_id: reviewerRows[1].reviewer_id,
                location_id: locationRows[4].location_id,
                company_id: companyRows[4].company_id,
                text: "Good food, but delivery was late.",
                first_name: "Jane",
                last_name: "Doe",
                author_url: "https://example2.com",
                certificate: "https://example.com/certificate",
                review_hash: crypto.createHash("sha256").update(`Jane Doe-https://example4.com-${Date.now()}-Good food, but delivery was late.`).digest("hex"),
                rating: 4,
                time: Date.now(),
                sentiment: "bad",
                source: "reviro",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter(entity => !existingHashes.includes(entity.review_hash));

        if (reviews.length > 0)
        {
            await queryInterface.bulkInsert("reviews", reviews);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("reviews", null, {});
    }
};
