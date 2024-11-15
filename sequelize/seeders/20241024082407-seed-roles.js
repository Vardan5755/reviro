"use strict";

const { v4: uuidv4 } = require("uuid");
/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const users = await queryInterface.sequelize.query("SELECT user_id FROM users;");
        const customers = await queryInterface.sequelize.query("SELECT customer_id FROM customers;");
        const reviewers = await queryInterface.sequelize.query("SELECT reviewer_id FROM reviewers;");
        const groups = await queryInterface.sequelize.query("SELECT group_id FROM groups;");

        const userRows = users[0];
        const customerRows = customers[0];
        const groupRows = groups[0];
        const reviewerRows = reviewers[0];

        await queryInterface.bulkInsert("roles", [
            {
                role_id: uuidv4(),
                user_id: userRows[0].user_id,
                group_id: groupRows[0].group_id,
                name: "Administrator",
                description: "Admin role with full access",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                role_id: uuidv4(),
                user_id: userRows[1].user_id,
                group_id: groupRows[1].group_id,
                name: "Sales Agent",
                description: "Sales Agent role with limited access",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                role_id: uuidv4(),
                customer_id: customerRows[0].customer_id,
                group_id: groupRows[2].group_id,
                name: "Customer",
                description: "Customer role with limited access",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                role_id: uuidv4(),
                reviewer_id: reviewerRows[0].reviewer_id,
                group_id: groupRows[3].group_id,
                name: "Reviewer",
                description: "Reviewer role with limited access",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                role_id: uuidv4(),
                customer_id: customerRows[2].customer_id,
                group_id: groupRows[4].group_id,
                name: "Super Admin",
                description: "Super Admin role",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("roles", null, {});
    }
};
