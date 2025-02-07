"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("contracts", {
            contract_id: {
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
            id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            template_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            name: {
                type: Sequelize.STRING
            },
            status: {
                type: Sequelize.STRING
            },
            locale: {
                type: Sequelize.STRING
            },
            email: {
                type: Sequelize.STRING,
                allowNull: false
            },
            mobile: {
                type: Sequelize.STRING
            },
            company_name: {
                type: Sequelize.STRING
            },
            signing_order: {
                type: Sequelize.STRING
            },
            auto_sign: {
                type: Sequelize.STRING
            },
            redirect_url: {
                type: Sequelize.STRING
            },
            sign_page_url: {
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
        await queryInterface.dropTable("contracts");
    }
};
