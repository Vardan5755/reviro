"use strict";

const crypto = require("crypto");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.addColumn("customer_orders", "customer_order_short_id", {
            type: Sequelize.STRING,
            allowNull: true
        });

        const [customer_orders] = await queryInterface.sequelize.query("SELECT customer_order_id FROM customer_orders");

        for (const customer_order of customer_orders)
        {
            const customer_order_short_id = crypto.createHash("sha1").update(customer_order.customer_order_id).digest("hex").substring(0, 3);
            await queryInterface.sequelize.query(
                "UPDATE customer_orders SET customer_order_short_id = :customer_order_short_id WHERE customer_order_id = :id",
                { replacements: { customer_order_short_id, id: customer_order.customer_order_id } }
            );
        }

        await queryInterface.changeColumn("customer_orders", "customer_order_short_id", {
            type: Sequelize.STRING,
            allowNull: false
        });
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.removeColumn("customer_orders", "customer_order_short_id");
    }
};
