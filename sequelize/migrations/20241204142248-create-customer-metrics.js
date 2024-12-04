"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("customer_metrics", {
            customer_metrics_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            customer_id: {
                type: Sequelize.STRING,
                unique: true,
                allowNull: false,
                references: {
                    model: "customers",
                    key: "customer_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            total_reviews: {
                type: Sequelize.BIGINT,
                defaultValue: 0,
                allowNull: false
            },
            total_good: {
                type: Sequelize.BIGINT,
                defaultValue: 0,
                allowNull: false
            },
            total_bad: {
                type: Sequelize.BIGINT,
                defaultValue: 0,
                allowNull: false
            },
            total_subscription_amount: {
                type: Sequelize.BIGINT,
                defaultValue: 0,
                allowNull: false
            },
            total_trees: {
                type: Sequelize.BIGINT,
                defaultValue: 0,
                allowNull: false
            },
            rating: {
                type: Sequelize.FLOAT,
                defaultValue: 0,
                allowNull: false
            },
            chart_data: {
                type: Sequelize.JSONB,
                defaultValue: [],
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
        await queryInterface.dropTable("customer_metrics");
    }
};
