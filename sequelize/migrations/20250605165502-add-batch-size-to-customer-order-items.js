"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
    async up(queryInterface, Sequelize)
    {
        await queryInterface.addColumn("customer_order_items", "batch_size", {
            type: Sequelize.BIGINT,
            allowNull: true,
            defaultValue: null
        });
    },

    async down(queryInterface, Sequelize)
    {
        await queryInterface.removeColumn("customer_order_items", "batch_size");
    }
};
