"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const existingTemplates = await queryInterface.sequelize.query("SELECT name FROM templates;");
        const existingTemplateNames = existingTemplates[0].map((row) => row.name);

        const templates = [
            {
                template_id: uuidv4(),
                name: "A4 Print Template",
                platform: "physical",
                file_path: "templates/a4_print_template.pdf",
                material_type: "physical",
                export_format: "pdf",
                default_x: 214,
                default_y: 100,
                default_width: 172,
                default_height: 172,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A6 Inlays",
                platform: "physical",
                file_path: "templates/a6_inlays.pdf",
                material_type: "physical",
                export_format: "pdf",
                default_x: 143,
                default_y: 95,
                default_width: 105,
                default_height: 105,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Digital Review Hero",
                platform: "web",
                file_path: "templates/digital_review_hero_jpg.jpg",
                material_type: "web",
                export_format: "jpg",
                default_x: 718,
                default_y: 2977,
                default_width: 780,
                default_height: 780,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Digital Review Hero",
                platform: "web",
                file_path: "templates/digital_review_hero_png.png",
                material_type: "web",
                export_format: "png",
                default_x: 718,
                default_y: 2977,
                default_width: 780,
                default_height: 780,
                created_at: Date.now(),
                updated_at: Date.now()
            }

            /// /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
            /// /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
            /// /////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
            // {
            //     template_id: uuidv4(),
            //     name: "Social Media Stories",
            //     platform: "web",
            //     file_path: "templates/social_media_stories_jpg.jpg",
            //     material_type: "story",
            //     export_format: "jpg",
            //     default_x: 30,
            //     default_y: 20,
            //     default_width: 0,
            //     default_height: 0,
            //     created_at: Date.now(),
            //     updated_at: Date.now()
            // },
            // {
            //     template_id: uuidv4(),
            //     name: "Social Media Stories",
            //     platform: "web",
            //     file_path: "templates/social_media_stories_png.png",
            //     material_type: "story",
            //     export_format: "png",
            //     default_x: 30,
            //     default_y: 20,
            //     default_width: 0,
            //     default_height: 0,
            //     created_at: Date.now(),
            //     updated_at: Date.now()
            // },
            // {
            //     template_id: uuidv4(),
            //     name: "Social Media Post",
            //     platform: "web",
            //     file_path: "templates/social_media_post_jpg.jpg",
            //     material_type: "post",
            //     export_format: "jpg",
            //     default_x: 30,
            //     default_y: 20,
            //     default_width: 0,
            //     default_height: 0,
            //     created_at: Date.now(),
            //     updated_at: Date.now()
            // },
            // {
            //     template_id: uuidv4(),
            //     name: "Social Media Post",
            //     platform: "web",
            //     file_path: "social_media_stories_png.png",
            //     material_type: "post",
            //     export_format: "png",
            //     default_x: 30,
            //     default_y: 20,
            //     default_width: 0,
            //     default_height: 0,
            //     created_at: Date.now(),
            //     updated_at: Date.now()
            // }
        ].filter((template) => !existingTemplateNames.includes(template.name));

        if (templates.length > 0)
        {
            await queryInterface.bulkInsert("templates", templates);
        }
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("templates", {});
    }
};
