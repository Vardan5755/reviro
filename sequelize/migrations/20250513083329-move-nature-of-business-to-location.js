"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.addColumn("locations", "nature_of_business", {
            type: Sequelize.STRING,
            allowNull: true
        });

        await queryInterface.sequelize.query(`
            UPDATE "locations" l
            SET nature_of_business = c.nature_of_business
            FROM "companies" c
            WHERE l.company_id = c.company_id
        `);

        await queryInterface.removeColumn("companies", "nature_of_business");
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.addColumn("companies", "nature_of_business", {
            type: Sequelize.STRING,
            allowNull: true
        });

        await queryInterface.sequelize.query(`
            UPDATE "companies" c
            SET nature_of_business = l.nature_of_business
            FROM "locations" l
            WHERE l.company_id = c.company_id
        `);

        await queryInterface.removeColumn("locations", "nature_of_business");
    }
};
