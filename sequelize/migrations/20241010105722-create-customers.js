"use strict";

/** @type {import('sequelize-cli').Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("customers", {
            customer_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            stripe_id: {
                type: Sequelize.STRING,
                allowNull: true
            },
            first_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            last_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            email: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },
            password: {
                type: Sequelize.STRING,
                allowNull: false
            },
            must_change_password: {
                type: Sequelize.BOOLEAN,
                allowNull: false
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                allowNull: false
            },
            gender: {
                type: Sequelize.STRING,
                allowNull: true
            },
            landing_number: {
                type: Sequelize.BIGINT,
                allowNull: true
            },
            source_of_client: {
                type: Sequelize.STRING,
                allowNull: true
            },
            responsible_sales_agent: {
                type: Sequelize.STRING,
                allowNull: true
            },
            business_goals: {
                type: Sequelize.STRING,
                allowNull: true
            },
            lead_id: {
                type: Sequelize.STRING,
                allowNull: true
            },
            profile_picture: {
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
        await queryInterface.dropTable("customers");
    }
};
