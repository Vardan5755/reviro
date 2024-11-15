"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("roles", {
            role_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            user_id: {
                type: Sequelize.STRING
            },
            customer_id: {
                type: Sequelize.STRING
            },
            reviewer_id: {
                type: Sequelize.STRING
            },
            group_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            description: {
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
        await queryInterface.dropTable("roles");
    }
};
