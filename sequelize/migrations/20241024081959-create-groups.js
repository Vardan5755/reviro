"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("groups", {
            group_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            partner_id: {
                type: Sequelize.STRING,
                unique: true,
                allowNull: true,
                references: {
                    model: "partners",
                    key: "partner_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },
            description: {
                type: Sequelize.STRING
            },
            label: {
                type: Sequelize.STRING,
                unique: true
            },
            is_editable: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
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
        await queryInterface.dropTable("groups");
    }
};
