"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("ngos", {
            ngo_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            reviewer_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            location_id: {
                type: Sequelize.STRING,
                allowNull: false
            },
            company_id: {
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
        await queryInterface.dropTable("ngos");
    }
};
