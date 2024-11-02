"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("groups", {
            group_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            user_id: {
                type: Sequelize.STRING,
                allowNull: true,
                references: {
                    model: "users",
                    key: "user_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            customer_id: {
                type: Sequelize.STRING,
                allowNull: true,
                references: {
                    model: "customers",
                    key: "customer_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            description: {
                type: Sequelize.STRING,
                allowNull: true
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
        await queryInterface.dropTable("groups");
    }
};
