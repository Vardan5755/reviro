"use strict";

/** @type {import('sequelize-cli').Migration} */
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
                type: Sequelize.STRING,
                allowNull: true
            },
            customer_id: {
                type: Sequelize.STRING,
                allowNull: true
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
        await queryInterface.dropTable("roles");
    }
};
