"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("review_tasks", {
            review_task_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            location_id: {
                type: Sequelize.STRING,
                defaultValue: 0,
                allowNull: false
            },
            company_id: {
                type: Sequelize.STRING,
                defaultValue: 0,
                allowNull: false
            },
            status: {
                type: Sequelize.STRING,
                defaultValue: 0,
                allowNull: false
            },
            external_task_id: {
                type: Sequelize.STRING,
                defaultValue: 0,
                allowNull: false
            },
            results_location: {
                type: Sequelize.STRING,
                defaultValue: 0,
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
        await queryInterface.dropTable("review_tasks");
    }
};
