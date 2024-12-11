import { InstantiationError } from "@errors/InstantiationError";
import {
    ShippingMiddlewares
} from "@modules/payment-service/routes/shipping/io/ShippingMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    ShippingControllerImpl
} from "source/modules/payment-service/controllers/shipping/impl/ShippingControllerImpl";
import {
    ShippingController
} from "source/modules/payment-service/controllers/shipping/ShippingController";

/**
 * Class representing the router for shipping-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ShippingRouter extends CustomRouter
{
    /**
     * The singleton instance of `ShippingRouter`.
     * */
    private static instance: ShippingRouter;

    /**
     * The controller instance for handling shipping-related requests.
     */
    private readonly controller: ShippingController;

    /** Creates an instance of `ShippingRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {ShippingController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: ShippingController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ShippingController.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ShippingRouter.
     *
     * @returns The singleton instance of ShippingRouter.
     */
    public static getInstance(): ShippingRouter
    {
        if (!ShippingRouter.instance)
        {
            ShippingRouter.instance = new ShippingRouter(ShippingControllerImpl.getInstance(), Enforce);
        }

        return ShippingRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...ShippingMiddlewares.common.fetchAllMiddlewares)
            .get(...ShippingMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...ShippingMiddlewares.common.createMiddlewares)
            .post(...ShippingMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.router.route("/:id")
            .all(...ShippingMiddlewares.common.idRouteMiddlewares)
            .get(...ShippingMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...ShippingMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...ShippingMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
