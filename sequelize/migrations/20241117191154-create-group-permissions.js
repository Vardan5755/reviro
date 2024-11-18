"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("role_permissions", {
            role_permission_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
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
            permission_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "permissions",
                    key: "permission_id"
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
        await queryInterface.dropTable("role_permissions");
    }
};
