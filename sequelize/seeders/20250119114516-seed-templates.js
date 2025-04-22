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
                name: "A3_1",
                platform: "physical",
                file_path: "templates/A3/a3_1",
                material_type: "a_3",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A3_2",
                platform: "physical",
                file_path: "templates/A3/a3_2",
                material_type: "a_3",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A3_3",
                platform: "physical",
                file_path: "templates/A3/a3_3",
                material_type: "a_3",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A3_4",
                platform: "physical",
                file_path: "templates/A3/a3_4",
                material_type: "a_3",
                export_format: "pdf",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A3_5",
                platform: "physical",
                file_path: "templates/A3/a3_5",
                material_type: "a_3",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A4_1",
                platform: "physical",
                file_path: "templates/A4/a4_1",
                material_type: "a_4",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A4_2",
                platform: "physical",
                file_path: "templates/A4/a4_2",
                material_type: "a_4",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A4_3",
                platform: "physical",
                file_path: "templates/A4/a4_3",
                material_type: "a_4",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A4_4",
                platform: "physical",
                file_path: "templates/A4/a4_4",
                material_type: "a_4",
                export_format: "pdf",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A4_5",
                platform: "physical",
                file_path: "templates/A4/a4_5",
                material_type: "a_4",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A6_1",
                platform: "physical",
                file_path: "templates/A6/a6_1",
                material_type: "a_6",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A6_2",
                platform: "physical",
                file_path: "templates/A6/a6_2",
                material_type: "a_6",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A6_3",
                platform: "physical",
                file_path: "templates/A6/a6_3",
                material_type: "a_6",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A6_4",
                platform: "physical",
                file_path: "templates/A6/a6_4",
                material_type: "a_6",
                export_format: "pdf",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "A6_5",
                platform: "physical",
                file_path: "templates/A6/a6_5",
                material_type: "a_6",
                export_format: "pdf",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_1",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_1",
                material_type: "social_media_post",
                export_format: "jpg",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_2",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_2",
                material_type: "social_media_post",
                export_format: "jpg",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_3",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_3",
                material_type: "social_media_post",
                export_format: "jpg",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_4",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_4",
                material_type: "social_media_post",
                export_format: "jpg",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_5",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_5",
                material_type: "social_media_post",
                export_format: "jpg",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_1",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_1",
                material_type: "social_media_post",
                export_format: "png",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_2",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_2",
                material_type: "social_media_post",
                export_format: "png",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_3",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_3",
                material_type: "social_media_post",
                export_format: "png",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_4",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_4",
                material_type: "social_media_post",
                export_format: "png",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "SocialMediaPost_5",
                platform: "web",
                file_path: "templates/SocialMediaPost/social_5",
                material_type: "social_media_post",
                export_format: "png",
                render_case: "NONE",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_1",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_1",
                material_type: "website_graphics",
                export_format: "jpg",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_2",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_2",
                material_type: "website_graphics",
                export_format: "jpg",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_3",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_3",
                material_type: "website_graphics",
                export_format: "jpg",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_4",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_4",
                material_type: "website_graphics",
                export_format: "jpg",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_5",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_5",
                material_type: "website_graphics",
                export_format: "jpg",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_1",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_1",
                material_type: "website_graphics",
                export_format: "png",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_2",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_2",
                material_type: "website_graphics",
                export_format: "png",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_3",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_3",
                material_type: "website_graphics",
                export_format: "png",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_4",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_4",
                material_type: "website_graphics",
                export_format: "png",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "WebsiteGraphics_5",
                platform: "web",
                file_path: "templates/WebsiteGraphics/wb_5",
                material_type: "website_graphics",
                export_format: "png",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_16_9_1",
                platform: "web",
                file_path: "templates/PresentationSlide_16_9/slide_1",
                material_type: "presentation_slide_16_9",
                export_format: "jpg",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_16_9_2",
                platform: "web",
                file_path: "templates/PresentationSlide_16_9/slide_2",
                material_type: "presentation_slide_16_9",
                export_format: "jpg",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_16_9_3",
                platform: "web",
                file_path: "templates/PresentationSlide_16_9/slide_3",
                material_type: "presentation_slide_16_9",
                export_format: "jpg",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_16_9_4",
                platform: "web",
                file_path: "templates/PresentationSlide_16_9/slide_4",
                material_type: "presentation_slide_16_9",
                export_format: "jpg",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_16_9_1",
                platform: "web",
                file_path: "templates/PresentationSlide_16_9/slide_1",
                material_type: "presentation_slide_16_9",
                export_format: "png",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_16_9_2",
                platform: "web",
                file_path: "templates/PresentationSlide_16_9/slide_2",
                material_type: "presentation_slide_16_9",
                export_format: "png",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_16_9_3",
                platform: "web",
                file_path: "templates/PresentationSlide_16_9/slide_3",
                material_type: "presentation_slide_16_9",
                export_format: "png",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_16_9_4",
                platform: "web",
                file_path: "templates/PresentationSlide_16_9/slide_4",
                material_type: "presentation_slide_16_9",
                export_format: "png",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_1",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_1",
                material_type: "presentation_slide_9_16",
                export_format: "jpg",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_2",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_2",
                material_type: "presentation_slide_9_16",
                export_format: "jpg",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_3",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_3",
                material_type: "presentation_slide_9_16",
                export_format: "jpg",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_4",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_4",
                material_type: "presentation_slide_9_16",
                export_format: "jpg",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_5",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_5",
                material_type: "presentation_slide_9_16",
                export_format: "jpg",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_1",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_1",
                material_type: "presentation_slide_9_16",
                export_format: "png",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_2",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_2",
                material_type: "presentation_slide_9_16",
                export_format: "png",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_3",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_3",
                material_type: "presentation_slide_9_16",
                export_format: "png",
                render_case: "QR_ONLY",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_4",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_4",
                material_type: "presentation_slide_9_16",
                export_format: "png",
                render_case: "QR_AND_URL",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                template_id: uuidv4(),
                name: "PresentationSlide_9_16_5",
                platform: "web",
                file_path: "templates/PresentationSlide_9_16/slide_5",
                material_type: "presentation_slide_9_16",
                export_format: "png",
                render_case: "QR_ONLY",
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
