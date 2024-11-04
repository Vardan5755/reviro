"use strict";

/** @type {import('sequelize-cli').Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("billings", {
            billing_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            company_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "companies",
                    key: "company_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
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
            billing_address: {
                type: Sequelize.STRING,
                allowNull: true
            },
            billing_street: {
                type: Sequelize.STRING,
                allowNull: false
            },
            billing_city: {
                type: Sequelize.STRING,
                allowNull: false
            },
            billing_country: {
                type: Sequelize.STRING,
                allowNull: false
            },
            billing_postal_code: {
                type: Sequelize.STRING,
                allowNull: false
            },
            billing_vat_number: {
                type: Sequelize.STRING,
                allowNull: false
            },
            payment_method: {
                type: Sequelize.STRING,
                allowNull: false
            },
            tax_id: {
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
        await queryInterface.dropTable("billings");
    }
};
