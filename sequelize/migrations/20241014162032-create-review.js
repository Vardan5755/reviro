"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("reviews", {
            review_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            location_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            company_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            reviewer_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            text: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            review_hash: {
                type: Sequelize.STRING,
                unique: true,
                allowNull: false
            },
            author_name: {
                type: Sequelize.STRING
            },
            author_url: {
                type: Sequelize.STRING
            },
            rating: {
                type: Sequelize.FLOAT,
                defaultValue: 0,
                allowNull: false
            },
            is_paid: {
                type: Sequelize.BOOLEAN,
                allowNull: false
            },
            time: {
                type: Sequelize.BIGINT,
                allowNull: false
            },
            sentiment: {
                type: Sequelize.STRING,
                allowNull: false
            },
            source: {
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
        await queryInterface.dropTable("reviews");
    }
};
