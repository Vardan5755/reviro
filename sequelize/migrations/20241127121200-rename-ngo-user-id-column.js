"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.renameColumn("ngos", "user_id", "reviewer_id");
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.removeColumn("ngos", "reviewer_id");
    }
};
