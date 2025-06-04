"use strict";

const crypto = require("crypto");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.addColumn("customers", "customer_short_id", {
            type: Sequelize.STRING,
            allowNull: true
        });

        const [customers] = await queryInterface.sequelize.query("SELECT customer_id FROM customers");

        for (const customer of customers)
        {
            const customer_short_id = crypto.createHash("sha1").update(customer.customer_id).digest("hex").substring(0, 3);
            await queryInterface.sequelize.query(
                "UPDATE customers SET customer_short_id = :customer_short_id WHERE customer_id = :id",
                { replacements: { customer_short_id, id: customer.customer_id } }
            );
        }

        await queryInterface.changeColumn("customers", "customer_short_id", {
            type: Sequelize.STRING,
            allowNull: false
        });
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.removeColumn("customers", "customer_short_id");
    }
};
