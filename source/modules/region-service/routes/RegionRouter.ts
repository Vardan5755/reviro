import { InstantiationError } from "@errors/InstantiationError";
import {
    RegionControllerImpl
} from "@modules/region-service/controllers/impl/RegionControllerImpl";
import {
    RegionController
} from "@modules/region-service/controllers/RegionController";
import {
    RegionMiddlewares
} from "@modules/region-service/routes/io/RegionMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for region-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class RegionRouter extends CustomRouter
{
    /**
     * The singleton instance of `RegionRouter`.
     * */
    private static instance: RegionRouter;

    /**
     * The controller instance for handling region-related requests.
     */
    private readonly controller: RegionController;

    /**
     * Creates an instance of `RegionRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {RegionController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: RegionController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RegionRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of RegionRouter.
     *
     * @returns The singleton instance of RegionRouter.
     */
    public static getInstance(): RegionRouter
    {
        if (!RegionRouter.instance)
        {
            RegionRouter.instance = new RegionRouter(RegionControllerImpl.getInstance(), Enforce);
        }

        return RegionRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Route to fetch all regions.
         */
        this.route("/")
            .all(...RegionMiddlewares.common.fetchAllMiddlewares)
            .get(...RegionMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        /**
         * Route to create a new region.
         */
        this.route("/create")
            .all(...RegionMiddlewares.common.createMiddlewares)
            .post(...RegionMiddlewares.create.createMiddlewares, this.controller.createHandler);
        /**
         * Route to fetch, update, or delete a region by ID.
         */
        this.route("/:id")
            .all(...RegionMiddlewares.common.idRouteMiddlewares)
            .get(...RegionMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...RegionMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...RegionMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
