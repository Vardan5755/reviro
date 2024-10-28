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
                    model: "customers",
                    key: "customer_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            payment_method_id: {
                type: Sequelize.STRING,
                allowNull: true
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            website: {
                type: Sequelize.STRING,
                allowNull: false
            },
            nature_of_business: {
                type: Sequelize.STRING,
                allowNull: false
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
        await queryInterface.dropTable("companies");
    }
};
