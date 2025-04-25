"use strict";

/** @type {import("sequelize-cli").Migration} */

module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("locations", {
            location_id: {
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
                allowNull: false
            },
            name: {
                type: Sequelize.STRING
            },
            place_id: {
                type: Sequelize.STRING,
                unique: true
            },
            address: {
                type: Sequelize.STRING
            },
            slug: {
                type: Sequelize.STRING,
                unique: true,
                allowNull: false
            },
            heroboard_name: {
                type: Sequelize.STRING
            },
            formal_language_enabled: {
                type: Sequelize.BOOLEAN,
                defaultValue: false
            },
            link: {
                type: Sequelize.STRING
            },
            image: {
                type: Sequelize.STRING
            },
            is_heroboard_active: {
                type: Sequelize.BOOLEAN,
                defaultValue: true
            },
            startup_box: {
                type: Sequelize.BOOLEAN,
                defaultValue: true
            },
            is_initial_fetch: {
                type: Sequelize.BOOLEAN,
                defaultValue: true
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
        await queryInterface.dropTable("locations");
    }
};
