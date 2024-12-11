import { InstantiationError } from "@errors/InstantiationError";
import {
    BillingMiddlewares
} from "@modules/payment-service/routes/billing/io/BillingMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    BillingController
} from "source/modules/payment-service/controllers/billing/BillingController";
import {
    BillingControllerImpl
} from "source/modules/payment-service/controllers/billing/impl/BillingControllerImpl";

/**
 * Class representing the router for billing-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class BillingRouter extends CustomRouter
{
    /**
     * The singleton instance of `BillingRouter`.
     * */
    private static instance: BillingRouter;

    /**
     * The controller instance for handling billing-related requests.
     */
    private readonly controller: BillingController;

    /** Creates an instance of `BillingRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {BillingController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: BillingController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use BillingController.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of BillingRouter.
     *
     * @returns The singleton instance of BillingRouter.
     */
    public static getInstance(): BillingRouter
    {
        if (!BillingRouter.instance)
        {
            BillingRouter.instance = new BillingRouter(BillingControllerImpl.getInstance(), Enforce);
        }

        return BillingRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...BillingMiddlewares.common.fetchAllMiddlewares)
            .get(...BillingMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...BillingMiddlewares.common.createMiddlewares)
            .post(...BillingMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.router.route("/:id")
            .all(...BillingMiddlewares.common.idRouteMiddlewares)
            .get(...BillingMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...BillingMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...BillingMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
