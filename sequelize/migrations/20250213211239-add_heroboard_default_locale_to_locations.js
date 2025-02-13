"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.addColumn("locations", "heroboard_default_locale", {
            type: Sequelize.STRING,
            allowNull: true
        });
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.removeColumn("customers", "phone_number");
    }
};
