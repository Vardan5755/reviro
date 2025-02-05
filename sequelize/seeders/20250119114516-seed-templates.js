"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const existingTemplates = await queryInterface.sequelize.query("SELECT file_path FROM templates;");
        const existingTemplateNames = existingTemplates[0].map((row) => row.file_path);

        const templates = [
            {
                template_id: uuidv4(),
                name: "A4 Print Template",
                platform: "physical",
                file_path: "templates/a4_print_template_en.pdf",
                preview_path: "/assets/templates/preview/a4_print_template_preview.png",
                material_type: "physical",
                export_format: "pdf",
                locale: "en",
                render_case: "QR_ONLY",
                default_x: 214,
                default_y: 100,
                default_text_x: 0,
                default_text_y: 0,
                text_input_width: 1073,
                default_width: 172,
                default_height: 172,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A4 Print Template",
                platform: "physical",
                file_path: "templates/a4_print_template_de.pdf",
                preview_path: "/assets/templates/preview/a4_print_template_preview.png",
                material_type: "physical",
                export_format: "pdf",
                locale: "de",
                render_case: "QR_ONLY",
                default_x: 214,
                default_y: 100,
                default_text_x: 0,
                default_text_y: 0,
                text_input_width: 1073,
                default_width: 172,
                default_height: 172,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A4 Print Template",
                platform: "physical",
                file_path: "templates/a4_print_template_formal_de.pdf",
                preview_path: "/assets/templates/preview/a4_print_template_preview.png",
                material_type: "physical",
                export_format: "pdf",
                locale: "de-formal",
                render_case: "QR_ONLY",
                default_x: 214,
                default_y: 100,
                default_text_x: 0,
                default_text_y: 0,
                text_input_width: 1073,
                default_width: 172,
                default_height: 172,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A6 Inlays",
                platform: "physical",
                file_path: "templates/a6_inlays_de.pdf",
                preview_path: "/assets/templates/preview/a6_inlays_preview.png",
                material_type: "physical",
                export_format: "pdf",
                locale: "de",
                render_case: "QR_AND_URL",
                default_x: 143,
                default_y: 95,
                default_text_x: 78,
                default_text_y: 64,
                text_input_width: 1073,
                default_width: 105,
                default_height: 105,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A6 Inlays",
                platform: "physical",
                file_path: "templates/a6_inlays_en.pdf",
                preview_path: "/assets/templates/preview/a6_inlays_preview.png",
                material_type: "physical",
                export_format: "pdf",
                locale: "en",
                render_case: "QR_AND_URL",
                default_x: 143,
                default_y: 95,
                default_text_x: 78,
                default_text_y: 64,
                text_input_width: 1073,
                default_width: 105,
                default_height: 105,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A6 Inlays",
                platform: "physical",
                file_path: "templates/a6_inlays_formal_de.pdf",
                preview_path: "/assets/templates/preview/a6_inlays_preview.png",
                material_type: "physical",
                export_format: "pdf",
                locale: "de-formal",
                render_case: "QR_AND_URL",
                default_x: 143,
                default_y: 95,
                default_text_x: 78,
                default_text_y: 64,
                text_input_width: 1073,
                default_width: 105,
                default_height: 105,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Digital Review Hero",
                platform: "web",
                file_path: "templates/digital_review_hero_jpg_de.jpg",
                preview_path: "/assets/templates/preview/digital_review_hero_preview.png",
                material_type: "web",
                export_format: "jpg",
                locale: "de",
                render_case: "QR_AND_URL",
                default_x: 670,
                default_y: 2837,
                default_text_x: 570,
                default_text_y: 4225,
                // In desighn should be - text_input_width: 1073.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1037,
                default_width: 780,
                default_height: 780,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Digital Review Hero",
                platform: "web",
                file_path: "templates/digital_review_hero_jpg_en.jpg",
                preview_path: "/assets/templates/preview/digital_review_hero_preview.png",
                material_type: "web",
                export_format: "jpg",
                locale: "en",
                render_case: "QR_AND_URL",
                default_x: 670,
                default_y: 2837,
                default_text_x: 570,
                default_text_y: 4225,
                // In desighn should be - text_input_width: 1073.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1037,
                default_width: 780,
                default_height: 780,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Digital Review Hero",
                platform: "web",
                file_path: "templates/digital_review_hero_jpg_formal_de.jpg",
                preview_path: "/assets/templates/preview/digital_review_hero_preview.png",
                material_type: "web",
                export_format: "jpg",
                locale: "de-formal",
                render_case: "QR_AND_URL",
                default_x: 670,
                default_y: 2837,
                default_text_x: 570,
                default_text_y: 4225,
                // In desighn should be - text_input_width: 1073.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1037,
                default_width: 780,
                default_height: 780,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Digital Review Hero",
                platform: "web",
                file_path: "templates/digital_review_hero_png_de.png",
                preview_path: "/assets/templates/preview/digital_review_hero_preview.png",
                material_type: "web",
                export_format: "png",
                locale: "de",
                render_case: "QR_AND_URL",
                default_x: 670,
                default_y: 2837,
                default_text_x: 570,
                default_text_y: 4225,
                // In desighn should be - text_input_width: 1073.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1037,
                default_width: 780,
                default_height: 780,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Digital Review Hero",
                platform: "web",
                file_path: "templates/digital_review_hero_png_en.png",
                preview_path: "/assets/templates/preview/digital_review_hero_preview.png",
                material_type: "web",
                export_format: "png",
                locale: "en",
                render_case: "QR_AND_URL",
                default_x: 670,
                default_y: 2837,
                default_text_x: 570,
                default_text_y: 4225,
                // In desighn should be - text_input_width: 1073.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1037,
                default_width: 780,
                default_height: 780,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Digital Review Hero",
                platform: "web",
                file_path: "templates/digital_review_hero_png_formal_de.png",
                preview_path: "/assets/templates/preview/digital_review_hero_preview.png",
                material_type: "web",
                export_format: "png",
                locale: "de-formal",
                render_case: "QR_AND_URL",
                default_x: 670,
                default_y: 2837,
                default_text_x: 570,
                default_text_y: 4225,
                // In desighn should be - text_input_width: 1073.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1037,
                default_width: 780,
                default_height: 780,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Stories",
                platform: "web",
                file_path: "templates/social_media_stories_jpg_de.jpg",
                preview_path: "/assets/templates/preview/social_media_stories_preview.png",
                material_type: "story",
                export_format: "jpg",
                locale: "de",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 3980,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Stories",
                platform: "web",
                file_path: "templates/social_media_stories_jpg_en.jpg",
                preview_path: "/assets/templates/preview/social_media_stories_preview.png",
                material_type: "story",
                export_format: "jpg",
                locale: "en",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 3980,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Stories",
                platform: "web",
                file_path: "templates/social_media_stories_jpg_formal_de.jpg",
                preview_path: "/assets/templates/preview/social_media_stories_preview.png",
                material_type: "story",
                export_format: "jpg",
                locale: "de-formal",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 3980,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Stories",
                platform: "web",
                file_path: "templates/social_media_stories_png_de.png",
                preview_path: "/assets/templates/preview/social_media_stories_preview.png",
                material_type: "story",
                export_format: "png",
                locale: "de",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 3980,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Stories",
                platform: "web",
                file_path: "templates/social_media_stories_png_en.png",
                preview_path: "/assets/templates/preview/social_media_stories_preview.png",
                material_type: "story",
                export_format: "png",
                locale: "en",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 3980,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Stories",
                platform: "web",
                file_path: "templates/social_media_stories_png_formal_de.png",
                preview_path: "/assets/templates/preview/social_media_stories_preview.png",
                material_type: "story",
                export_format: "png",
                locale: "de-formal",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 3980,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Post",
                platform: "web",
                file_path: "templates/social_media_post_jpg_de.jpg",
                preview_path: "/assets/templates/preview/social_media_post_preview.png",
                material_type: "post",
                export_format: "jpg",
                locale: "de",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 2920,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Post",
                platform: "web",
                file_path: "templates/social_media_post_jpg_en.jpg",
                preview_path: "/assets/templates/preview/social_media_post_preview.png",
                material_type: "post",
                export_format: "jpg",
                locale: "en",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 2920,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Post",
                platform: "web",
                file_path: "templates/social_media_post_jpg_formal_de.jpg",
                preview_path: "/assets/templates/preview/social_media_post_preview.png",
                material_type: "post",
                export_format: "jpg",
                locale: "de-formal",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 2920,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Post",
                platform: "web",
                file_path: "templates/social_media_post_png_de.png",
                preview_path: "/assets/templates/preview/social_media_post_preview.png",
                material_type: "post",
                export_format: "png",
                locale: "de",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 2920,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Post",
                platform: "web",
                file_path: "templates/social_media_post_png_en.png",
                preview_path: "/assets/templates/preview/social_media_post_preview.png",
                material_type: "post",
                export_format: "png",
                locale: "en",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 2920,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "Social Media Post",
                platform: "web",
                file_path: "templates/social_media_post_png_formal_de.png",
                preview_path: "/assets/templates/preview/social_media_post_preview.png",
                material_type: "post",
                export_format: "png",
                locale: "de-formal",
                render_case: "URL_ONLY",
                default_x: 30,
                default_y: 20,
                default_text_x: 480,
                default_text_y: 2920,
                // In desighn should be - text_input_width: 1276.
                // In the code is the adjusted number to fit the design.
                text_input_width: 1260,
                default_width: 0,
                default_height: 0,
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ].filter((template) => !existingTemplateNames.includes(template.file_path));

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
