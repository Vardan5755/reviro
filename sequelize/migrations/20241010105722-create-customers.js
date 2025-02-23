"use strict";

/** @type {import("sequelize-cli").Migration} */

const joi = require("joi");
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("customers", {
            customer_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            google_id: {
                type: Sequelize.STRING,
                unique: true
            },
            first_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            last_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            phone_number: {
                type: Sequelize.STRING
            },
            customer_call_date: {
                type: Sequelize.BIGINT
            },
            onboarding_status: {
                type: Sequelize.STRING,
                allowNull: false
            },
            image: {
                type: Sequelize.STRING
            },
            email: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },
            password: {
                type: Sequelize.STRING
            },
            must_change_password: {
                type: Sequelize.BOOLEAN
            },
            is_self_onboarded: {
                type: Sequelize.BOOLEAN,
                allowNull: false
            },
            gender: {
                type: Sequelize.STRING
            },
            title: {
                type: Sequelize.STRING
            },
            landline_number: {
                type: Sequelize.STRING
            },
            source_of_client: {
                type: Sequelize.STRING
            },
            stripe_account: {
                type: Sequelize.STRING,
                allowNull: false
            },
            responsible_sales_agent: {
                type: Sequelize.STRING
            },
            business_goals: {
                type: Sequelize.ARRAY(Sequelize.STRING)
            },
            lead_id: {
                type: Sequelize.STRING
            },
            profile_picture: {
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
        await queryInterface.dropTable("customers");
    }
};
