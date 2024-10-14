"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.createTable("users", {
            user_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true
            },
            google_id: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },
            location_id: {
                type: Sequelize.STRING,
                allowNull: true,
                references: {
                    model: "locations",
                    key: "location_id"
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE"
            },
            first_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            last_name: {
                type: Sequelize.STRING,
                allowNull: false
            },
            email: {
                type: Sequelize.STRING,
                allowNull: false
            },
            profile_picture: {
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

        await queryInterface.addIndex("users", ["google_id"], {
            name: "user_google_id_index",
            unique: false
        });
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.dropTable("users");
    }
};
