"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("subscriptions", {
            subscription_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true,
                defaultValue: Sequelize.UUIDV4
            },
            customer_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "customers",
                    key: "id"
                },
                onUpdate: "CASCADE",
                onDelete: "SET NULL"
            },
            subscription_duration: {
                type: Sequelize.STRING,
                allowNull: false
            },
            subscription_start_date: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            subscription_billing_start_date: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            licence_fee: {
                type: Sequelize.STRING,
                allowNull: false
            },
            social_contribution_fee: {
                type: Sequelize.STRING,
                allowNull: false
            },
            licence_billing_cycle: {
                type: Sequelize.STRING,
                allowNull: false
            },
            updated_at: {
                type: Sequelize.BIGINT,
                allowNull: false,
                defaultValue: () => Date.now()
            },
            company_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "companies",  // The table name for the Company model
                    key: "id"
                },
                onUpdate: "CASCADE",
                onDelete: "SET NULL"
            }
        });
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("subscriptions", null, {});
    }
};
