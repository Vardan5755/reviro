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
            address: {
                type: Sequelize.STRING,
                allowNull: false
            },
            street: {
                type: Sequelize.STRING,
                allowNull: false
            },
            city: {
                type: Sequelize.STRING,
                allowNull: false
            },
            country: {
                type: Sequelize.STRING,
                allowNull: false
            },
            postcode: {
                type: Sequelize.STRING,
                allowNull: false
            },
            vat_number: {
                type: Sequelize.STRING
            },
            payment_method: {
                type: Sequelize.STRING,
                allowNull: false
            },
            tax_id: {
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
        await queryInterface.dropTable("billings");
    }
};
