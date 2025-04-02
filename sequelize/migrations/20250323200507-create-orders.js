"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.createTable("orders", {
            order_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            partner_id: {
                type: Sequelize.STRING,
                references: {
                    model: "partners",
                    key: "partner_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            status: {
                type: Sequelize.STRING,
                allowNull: false
            },
            files_path: {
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

    async down (queryInterface, Sequelize)
    {
        await queryInterface.dropTable("orders");
    }
};
