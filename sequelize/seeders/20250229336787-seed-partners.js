"use strict";

const { v4: uuidv4 } = require("uuid");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.bulkInsert("partners", [
            {
                partner_id: uuidv4(),
                name: "Partner 1",
                region: "Region 1",
                status: "Active",
                type: "Partner",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                partner_id: uuidv4(),
                name: "Partner 2",
                region: "Region 2",
                status: "Active",
                type: "Partner",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("partners", null, {});
    }
};
