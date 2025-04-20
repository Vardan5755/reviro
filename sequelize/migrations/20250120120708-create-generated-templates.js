"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("generated_templates", {
            generated_template_id: {
                type: Sequelize.STRING,
                primaryKey: true,
                allowNull: false
            },
            location_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "locations",
                    key: "location_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            template_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "templates",
                    key: "template_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            qr_code: {
                type: Sequelize.STRING,
                allowNull: false
            },
            generated_path: {
                type: Sequelize.STRING,
                allowNull: false
            },
            locale: {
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
        await queryInterface.dropTable("generated_templates");
    }
};
