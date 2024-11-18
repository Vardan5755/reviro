"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("customer_groups", {
            customer_group_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            customer_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "customers",
                    key: "customer_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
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
        await queryInterface.dropTable("customer_groups");
    }
};
