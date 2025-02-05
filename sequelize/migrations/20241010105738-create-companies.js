"use strict";

/** @type {import("sequelize-cli").Migration} */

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
                type: Sequelize.STRING
            },
            stripe_customer_id: {
                type: Sequelize.STRING
            },
            stripe_account: {
                type: Sequelize.STRING,
                allowNull: false
            },
            stripe_subscription_id: {
                type: Sequelize.STRING
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            website: {
                type: Sequelize.STRING
            },
            nature_of_business: {
                type: Sequelize.STRING
            },
            size: {
                type: Sequelize.STRING
            },
            image: {
                type: Sequelize.STRING
            },
            payment_method_last_4: {
                type: Sequelize.STRING
            },
            payment_method_type: {
                type: Sequelize.STRING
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
