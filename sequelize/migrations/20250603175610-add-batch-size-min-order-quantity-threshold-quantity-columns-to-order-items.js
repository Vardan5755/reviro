"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up (queryInterface, Sequelize)
    {
        await queryInterface.addColumn("order_items", "batch_size", {
            type: Sequelize.INTEGER
        });

        await queryInterface.addColumn("order_items", "min_order_quantity", {
            type: Sequelize.INTEGER
        });

        await queryInterface.addColumn("order_items", "threshold_quantity", {
            type: Sequelize.INTEGER
        });
    },

    async down (queryInterface, Sequelize)
    {
        await queryInterface.removeColumn("order_items", "batch_size");
        await queryInterface.removeColumn("order_items", "min_order_quantity");
        await queryInterface.removeColumn("order_items", "threshold_quantity");
    }
};
