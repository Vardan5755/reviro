import { InstantiationError } from "@errors/InstantiationError";
import {
    LocationControllerImpl
} from "@modules/location-service/controllers/location/impl/LocationControllerImpl";
import {
    LocationController
} from "@modules/location-service/controllers/location/LocationController";
import {
    LocationMiddlewares
} from "@modules/location-service/routes/location/io/LocationMiddlewares";
import {
    LocationRouterSelf
} from "@modules/location-service/routes/location/LocationRouterSelf";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for location-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class LocationRouter extends CustomRouter
{
    /**
     * The singleton instance of `LocationRouter`.
     * */
    private static instance: LocationRouter;

    /**
     * The controller instance for handling location-related requests.
     */
    private readonly controller: LocationController;

    /**
     * Creates an instance of `LocationRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {LocationController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: LocationController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of LocationRouter.
     *
     * @returns The singleton instance of LocationRouter.
     */
    public static getInstance(): LocationRouter
    {
        if (!LocationRouter.instance)
        {
            LocationRouter.instance = new LocationRouter(LocationControllerImpl.getInstance(), Enforce);
        }

        return LocationRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `LocationRouterSelf` for handling `/self` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/self", LocationRouterSelf.getInstance());

        /**
         * Route to fetch all locations.
         */
        this.route("/")
            .all(...LocationMiddlewares.common.fetchAllMiddlewares)
            .get(...LocationMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        /**
         * Route to create a new location.
         */
        this.route("/create")
            .all(...LocationMiddlewares.common.createMiddlewares)
            .post(...LocationMiddlewares.create.createMiddlewares, this.controller.createHandler);

        /**
         * Route to get the oldest review date.
         */
        this.route("/oldest/:id")
            .all(...LocationMiddlewares.common.idRouteMiddlewares)
            .get(...LocationMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchOldestReviewDateByLocationIdHandler);

        /**
         * Route to fetch, update, or delete a location by ID.
         */
        this.route("/:id")
            .get(...LocationMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...LocationMiddlewares.common.idRouteMiddlewares, ...LocationMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...LocationMiddlewares.common.idRouteMiddlewares, ...LocationMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);

        // TODO: Changing the order of middlewares to apply common middlewares selectively to methods other than .get
        //  to be able to fetch location by id without applying common middlewares ( verify, authorize, etc.) from heroboard
        //  fix this later to prevent security issues
        //  this.route("/:id")
        //      .all(...LocationMiddlewares.common.idRouteMiddlewares)
        //      .get(...LocationMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
        //      .put(...LocationMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
        //      .delete(...LocationMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
