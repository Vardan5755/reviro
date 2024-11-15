"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        const users = await queryInterface.sequelize.query("SELECT user_id FROM users;");
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        const reviewers = await queryInterface.sequelize.query("SELECT reviewer_id FROM reviewers;");

        const userRows = users[0];
        const customerRows = customers[0];
        const reviewerRows = reviewers[0];

        await queryInterface.bulkInsert("groups", [
            {
                group_id: uuidv4(),
                user_id: userRows[0].user_id,
                name: "Admin",
                description: "Group for administrators",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                group_id: uuidv4(),
                user_id: userRows[1].user_id,
                name: "User Group",
                description: "Group for regular users",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                group_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                name: "Customer Group",
                description: "Group for customers",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                group_id: uuidv4(),
                reviewer_id: reviewerRows[0].reviewer_id,
                name: "Reviewer Group",
                description: "Group for reviewers",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                group_id: uuidv4(),
                customer_id: customerRows[2].customer_id,
                name: "Super Admin Group",
                description: "Group for customers",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("groups", null, {});
    }
};
