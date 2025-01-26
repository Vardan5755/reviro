"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("templates", {
            template_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            platform: {
                type: Sequelize.STRING,
                allowNull: false
            },
            file_path: {
                type: Sequelize.STRING,
                allowNull: false
            },
            preview_path: {
                type: Sequelize.STRING,
                allowNull: false
            },
            material_type: {
                type: Sequelize.STRING,
                allowNull: false
            },
            export_format: {
                type: Sequelize.STRING,
                allowNull: false
            },
            locale: {
                type: Sequelize.STRING,
                allowNull: false
            },
            render_case: {
                type: Sequelize.STRING,
                allowNull: false
            },
            default_x: {
                type: Sequelize.FLOAT,
                allowNull: false
            },
            default_y: {
                type: Sequelize.FLOAT,
                allowNull: false
            },
            default_width: {
                type: Sequelize.FLOAT,
                allowNull: false
            },
            default_height: {
                type: Sequelize.FLOAT,
                allowNull: false
            },
            default_text_x: {
                type: Sequelize.FLOAT,
                allowNull: false
            },
            default_text_y: {
                type: Sequelize.FLOAT,
                allowNull: false
            },
            text_input_width: {
                type: Sequelize.FLOAT,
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
        await queryInterface.dropTable("templates");
    }
};
