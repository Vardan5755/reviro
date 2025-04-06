"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("customer_orders", {
            customer_order_id: {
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
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            company_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "companies",
                    key: "company_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            partner_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "partners",
                    key: "partner_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            location_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "locations",
                    key: "location_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            priority: {
                type: Sequelize.STRING,
                allowNull: false
            },
            status: {
                type: Sequelize.STRING,
                allowNull: false
            },
            tracking_id: {
                type: Sequelize.STRING
            },
            image: {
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
        await queryInterface.dropTable("customer_orders");
    }
};
