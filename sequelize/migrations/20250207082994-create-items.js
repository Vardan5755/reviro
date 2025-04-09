"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("items", {
            item_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            name: {
                type: Sequelize.STRING,
                unique: true,
                allowNull: false
            },
            price_per_batch: {
                type: Sequelize.FLOAT,
                allowNull: false
            },
            currency: {
                type: Sequelize.STRING,
                allowNull: false
            },
            language: {
                type: Sequelize.STRING,
                allowNull: false
            },
            batch_size: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            status: {
                type: Sequelize.STRING,
                allowNull: false
            },
            template: {
                type: Sequelize.STRING,
                allowNull: false
            },
            preview: {
                type: Sequelize.STRING,
                allowNull: false
            },
            description: {
                type: Sequelize.STRING
            },
            min_order_quantity: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            heroboard_url: {
                type: Sequelize.STRING,
                unique: true,
                index: true,
                allowNull: false
            },
            threshold_quantity: {
                type: Sequelize.BIGINT,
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
        await queryInterface.dropTable("items");
    }
};
