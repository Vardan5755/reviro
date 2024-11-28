"use strict";

/** @type {import("sequelize-cli").Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("subscriptions", {
            subscription_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            location_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "locations",
                    key: "location_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            customer_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            company_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            trial_duration: {
                type: Sequelize.BIGINT
            },
            duration: {
                type: Sequelize.STRING,
                allowNull: false
            },
            start_date: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            billing_start_date: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            licence_fee: {
                type: Sequelize.FLOAT,
                allowNull: false
            },
            price_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            currency: {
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
        await queryInterface.dropTable("subscriptions");
    }
};
