import { InstantiationError } from "@errors/InstantiationError";
import {
    LocationControllerImpl
} from "@modules/location-service/controllers/location/impl/LocationControllerImpl";
import {
    LocationController
} from "@modules/location-service/controllers/location/LocationController";
import {
    LocationSelfMiddlewares
} from "@modules/location-service/routes/location/io/LocationMiddlewaresSelf";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for self-customer-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class LocationRouterSelf extends CustomRouter
{
    /**
     * The singleton instance of `LocationRouterSelf`.
     * */
    private static instance: LocationRouterSelf;

    /**
     * The controller instance for handling self-location related requests.
     */
    private readonly controller: LocationController;

    /**
     * Creates an instance of `LocationRouterSelf`.
     * Initializes the router with the provided controller.
     *
     * @param {LocationController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: LocationController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationRouterSelf.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of LocationRouterSelf.
     *
     * @returns The singleton instance of LocationRouterSelf.
     */
    public static getInstance(): LocationRouterSelf
    {
        if (!LocationRouterSelf.instance)
        {
            LocationRouterSelf.instance = new LocationRouterSelf(LocationControllerImpl.getInstance(), Enforce);
        }

        return LocationRouterSelf.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/create")
            .all(...LocationSelfMiddlewares.common.createMiddlewares)
            .post(...LocationSelfMiddlewares.create.createMiddlewares, this.controller.createSelfHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
