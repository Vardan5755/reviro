import { InstantiationError } from "@errors/InstantiationError";
import {
    CustomerOrderController
} from "@modules/fulfillment-service/controllers/customer-order/CustomerOrderController";
import {
    CustomerOrderControllerImpl
} from "@modules/fulfillment-service/controllers/customer-order/impl/CustomerOrderControllerImpl";
import {
    CustomerOrderMiddlewares
} from "@modules/fulfillment-service/routes/customer-order/io/CustomerOrderMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for customer-order-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CustomerOrderRouter extends CustomRouter
{
    /**
     * The singleton instance of `CustomerOrderRouter`.
     * */
    private static instance: CustomerOrderRouter;

    /**
     * The controller instance for handling customer-order-related requests.
     */
    private readonly controller: CustomerOrderController;

    /**
     * Creates an instance of `CustomerOrderRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {CustomerOrderController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CustomerOrderController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerOrderRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CustomerOrderRouter.
     *
     * @returns The singleton instance of CustomerOrderRouter.
     */
    public static getInstance(): CustomerOrderRouter
    {
        if (!CustomerOrderRouter.instance)
        {
            CustomerOrderRouter.instance = new CustomerOrderRouter(CustomerOrderControllerImpl.getInstance(), Enforce);
        }

        return CustomerOrderRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Route to fetch all customer-orders.
         */
        this.route("/")
            .all(...CustomerOrderMiddlewares.common.fetchAllMiddlewares)
            .get(...CustomerOrderMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        /**
         * Route to create a new customer-order.
         */
        this.route("/create")
            .all(...CustomerOrderMiddlewares.common.createMiddlewares)
            .post(...CustomerOrderMiddlewares.create.createMiddlewares, this.controller.createHandler);

        /**
         * Route to bulk update customer-order statuses.
         */
        this.route("/bulk")
            .all(...CustomerOrderMiddlewares.common.bulkMiddlewares)
            .put(...CustomerOrderMiddlewares.update.bulkUpdateMiddlewares, this.controller.updateStatusesBatchHandler);

        /**
         * Route to assign batches to a customer-order.
         */
        this.route("/:id/assign-batches")
            .all(...CustomerOrderMiddlewares.common.createMiddlewares)
            .post(...CustomerOrderMiddlewares.create.assignBatchesMiddlewares, this.controller.assignBatchesToCustomerOrderHandler);

        /**
         * Route to fetch, update, or delete a customer-order by ID.
         */
        this.route("/:id")
            .all(...CustomerOrderMiddlewares.common.idRouteMiddlewares)
            .get(...CustomerOrderMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...CustomerOrderMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...CustomerOrderMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
