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
            google_id: {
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
                allowNull: true
            },
            status: {
                type: Sequelize.STRING,
                allowNull: false
            },
            gender: {
                type: Sequelize.STRING,
                allowNull: false
            },
            landing_number: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            source_of_client: {
                type: Sequelize.STRING,
                allowNull: false
            },
            responsible_sales_agent: {
                type: Sequelize.STRING,
                allowNull: false
            },
            business_goals: {
                type: Sequelize.STRING,
                allowNull: false
            },
            lead_id: {
                type: Sequelize.STRING,
                allowNull: false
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
