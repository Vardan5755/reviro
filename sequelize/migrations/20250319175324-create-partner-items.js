"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("partner_items", {
            partner_item_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            partner_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "partners",
                    key: "partner_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            item_id: {
                type: Sequelize.STRING,
                allowNull: false,
                references: {
                    model: "items",
                    key: "item_id"
                },
                onDelete: "CASCADE",
                onUpdate: "CASCADE"
            },
            current_stock: {
                type: Sequelize.BIGINT,
                allowNull: false,
                defaultValue: 0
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
        await queryInterface.dropTable("partner_items");
    }
};
