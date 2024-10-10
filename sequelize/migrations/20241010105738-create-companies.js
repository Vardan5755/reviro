"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("companies", {
            company_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            customer_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "customers", // References the customers table
                    key: "customer_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            createdAt: {
                type: Sequelize.BIGINT,
                allowNull: false,
                defaultValue: Date.now()
            },
            updatedAt: {
                type: Sequelize.BIGINT,
                allowNull: false,
                defaultValue: Date.now()
            }
        });
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.dropTable("companies");
    }
};
