import { InstantiationError } from "@errors/InstantiationError";
import { PartnerController } from "@modules/fulfillment-service/controllers/partner/PartnerController";
import { PartnerMiddlewares } from "@modules/fulfillment-service/routes/partner/io/PartnerMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";
import { PartnerControllerImpl } from "@modules/fulfillment-service/controllers/partner/impl/PartnerControllerImpl";

/**
 * Class representing the router for partner-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class PartnerRouter extends CustomRouter
{
    /**
     * The singleton instance of `PartnerRouter`.
     * */
    private static instance: PartnerRouter;

    /**
     * The controller instance for handling partner-related requests.
     */
    private readonly controller: PartnerController;

    /**
     * Creates an instance of `PartnerRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {PartnerController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: PartnerController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PartnerRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of PartnerRouter.
     *
     * @returns The singleton instance of PartnerRouter.
     */
    public static getInstance(): PartnerRouter
    {
        if (!PartnerRouter.instance)
        {
            PartnerRouter.instance = new PartnerRouter(PartnerControllerImpl.getInstance(), Enforce);
        }

        return PartnerRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Route to fetch all partners.
         */
        this.route("/")
            .all(...PartnerMiddlewares.common.fetchAllMiddlewares)
            .get(...PartnerMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        /**
         * Route to create a new partner.
         */
        this.route("/create")
            .all(...PartnerMiddlewares.common.createMiddlewares)
            .post(...PartnerMiddlewares.create.createMiddlewares, this.controller.createHandler);
        /**
         * Route to fetch, update, or delete a partner by ID.
         */
        this.route("/:id")
            .all(...PartnerMiddlewares.common.idRouteMiddlewares)
            .get(...PartnerMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...PartnerMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...PartnerMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
