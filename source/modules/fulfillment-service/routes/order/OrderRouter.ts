import { InstantiationError } from "@errors/InstantiationError";
import {
    OrderControllerImpl
} from "@modules/fulfillment-service/controllers/order/impl/OrderControllerImpl";
import {
    OrderController
} from "@modules/fulfillment-service/controllers/order/OrderController";
import {
    OrderMiddlewares
} from "@modules/fulfillment-service/routes/order/io/OrderMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for order-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class OrderRouter extends CustomRouter
{
    /**
     * The singleton instance of `OrderRouter`.
     * */
    private static instance: OrderRouter;

    /**
     * The controller instance for handling order-related requests.
     */
    private readonly controller: OrderController;

    /**
     * Creates an instance of `OrderRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {OrderController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: OrderController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use OrderRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of OrderRouter.
     *
     * @returns The singleton instance of OrderRouter.
     */
    public static getInstance(): OrderRouter
    {
        if (!OrderRouter.instance)
        {
            OrderRouter.instance = new OrderRouter(OrderControllerImpl.getInstance(), Enforce);
        }

        return OrderRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...OrderMiddlewares.common.fetchAllMiddlewares)
            .get(...OrderMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...OrderMiddlewares.common.createMiddlewares)
            .post(...OrderMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/send-email/:id")
            .all(...OrderMiddlewares.common.createMiddlewares)
            .post(...OrderMiddlewares.create.emailMiddlewares, this.controller.sendOrderZipEmailHandler);

        this.route("/:id")
            .all(...OrderMiddlewares.common.idRouteMiddlewares)
            .get(...OrderMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...OrderMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...OrderMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
