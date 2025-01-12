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
                type: Sequelize.TEXT
            },
            review_hash: {
                type: Sequelize.STRING,
                unique: true,
                allowNull: false
            },
            first_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            last_name: {
                type: Sequelize.STRING
            },
            author_url: {
                type: Sequelize.STRING
            },
            certificate: {
                type: Sequelize.STRING
            },
            rating: {
                type: Sequelize.FLOAT,
                defaultValue: 0,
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
            payable: {
                type: Sequelize.BOOLEAN,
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
