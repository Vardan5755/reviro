"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("group_permissions", {
            group_permission_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            group_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "groups",
                    key: "group_id"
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
        await queryInterface.dropTable("group_permissions");
    }
};
