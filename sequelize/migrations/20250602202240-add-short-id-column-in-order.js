"use strict";

const crypto = require("crypto");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.addColumn("orders", "order_short_id", {
            type: Sequelize.STRING,
            allowNull: true
        });

        const [orders] = await queryInterface.sequelize.query("SELECT order_id FROM orders");

        for (const order of orders)
        {
            const order_short_id = crypto.createHash("sha1").update(order.order_id).digest("hex").substring(0, 3);
            await queryInterface.sequelize.query(
                "UPDATE orders SET order_short_id = :order_short_id WHERE order_id = :id",
                { replacements: { order_short_id, id: order.order_id } }
            );
        }

        await queryInterface.changeColumn("orders", "order_short_id", {
            type: Sequelize.STRING,
            allowNull: false
        });
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.removeColumn("orders", "order_short_id");
    }
};
