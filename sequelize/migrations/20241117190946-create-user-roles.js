"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("user_roles", {
            user_role_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            user_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "users",
                    key: "user_id"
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
        await queryInterface.dropTable("user_roles");
    }
};
