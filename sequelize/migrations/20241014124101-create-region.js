"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.createTable("regions", {
            region_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            iso: {
                type: Sequelize.STRING,
                unique: true,
                allowNull: false
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            currency_code: {
                type: Sequelize.STRING,
                allowNull: false
            },
            currency_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            phone: {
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

    async down (queryInterface, Sequelize)
    {
        await queryInterface.dropTable("regions");
    }
};
