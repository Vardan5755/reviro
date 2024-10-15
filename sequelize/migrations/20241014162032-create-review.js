"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("reviews", {
            review_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            user_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "users",
                    key: "user_id"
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
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            comment: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            is_paid: {
                type: Sequelize.BOOLEAN,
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
