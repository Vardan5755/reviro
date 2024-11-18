"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("reviewer_roles", {
            reviewer_role_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            reviewer_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "reviewers",
                    key: "reviewer_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            role_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "roles",
                    key: "role_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            created_at: {
                type: Sequelize.BIGINT,
                allowNull: false,
                defaultValue: Date.now()
            },
            updated_at: {
                type: Sequelize.BIGINT,
                allowNull: false,
                defaultValue: Date.now()
            }
        });
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.dropTable("reviewer_roles");
    }
};
