"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("users", {
            user_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            parent_id: {
                type: Sequelize.STRING
            },
            partner_id: {
                type: Sequelize.STRING,
                allowNull: true,
                references: {
                    model: "partners",
                    key: "partner_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            google_id: {
                type: Sequelize.STRING,
                unique: true
            },
            first_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            last_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            gender: {
                type: Sequelize.STRING
            },
            title: {
                type: Sequelize.STRING
            },
            phone_number: {
                type: Sequelize.STRING
            },
            landline_number: {
                type: Sequelize.STRING
            },
            image: {
                type: Sequelize.STRING
            },
            password: {
                type: Sequelize.STRING
            },
            email: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                allowNull: false
            },
            is_external: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false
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
        await queryInterface.dropTable("users");
    }
};
