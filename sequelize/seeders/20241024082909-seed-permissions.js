"use strict";

const { v4: uuidv4 } = require("uuid");
/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        const groups = await queryInterface.sequelize.query("SELECT group_id FROM groups;");
        const roles = await queryInterface.sequelize.query("SELECT role_id FROM roles;");
        const roleRows = roles[0];
        const groupRows = groups[0];
        await queryInterface.bulkInsert("permissions", [
            {
                permission_id: uuidv4(),
                group_id: groupRows[0].group_id,
                role_id: roleRows[0].role_id,
                name: "create:customer",
                tag: "Customer",
                description: "Permission to create a customer",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                permission_id: uuidv4(),
                group_id: groupRows[1].group_id,
                role_id: roleRows[1].role_id,
                name: "onboard:customer",
                tag: "Customer",
                description: "Permission to onboard a customer",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                permission_id: uuidv4(),
                group_id: groupRows[2].group_id,
                role_id: roleRows[2].role_id,
                name: "read:company",
                tag: "Company",
                description: "Permission to get a company",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                permission_id: uuidv4(),
                group_id: groupRows[2].group_id,
                role_id: roleRows[2].role_id,
                name: "read:customer",
                tag: "Customer",
                description: "Permission to read a customer",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                permission_id: uuidv4(),
                group_id: groupRows[3].group_id,
                role_id: roleRows[3].role_id,
                name: "create:company",
                tag: "Company",
                description: "Permission to create a company",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            {
                permission_id: uuidv4(),
                group_id: groupRows[4].group_id,
                role_id: roleRows[4].role_id,
                name: "create:customer",
                tag: "Customer",
                description: "Permission to create a customer",
                created_at: Date.now(),
                updated_at: Date.now()
            }
        ]);
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.bulkDelete("permissions", null, {});
    }
};
