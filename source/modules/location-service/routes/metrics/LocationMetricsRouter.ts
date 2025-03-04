import { InstantiationError } from "@errors/InstantiationError";
import {
    LocationMetricsControllerImpl
} from "@modules/location-service/controllers/metrics/impl/LocationMetricsControllerImpl";
import {
    LocationMetricsController
} from "@modules/location-service/controllers/metrics/LocationMetricsController";
import {
    LocationMetricsMiddlewares
} from "@modules/location-service/routes/metrics/io/LocationMetricsMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for location metrics-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class LocationMetricsRouter extends CustomRouter
{
    /**
     * The singleton instance of `LocationMetricsRouter`.
     * */
    private static instance: LocationMetricsRouter;

    /**
     * The controller instance for handling location metrics-related requests.
     */
    private readonly controller: LocationMetricsController;

    /**
     * Creates an instance of `LocationMetricsRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {LocationMetricsController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: LocationMetricsController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationMetricsRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of LocationMetricsRouter.
     *
     * @returns The singleton instance of LocationMetricsRouter.
     */
    public static getInstance(): LocationMetricsRouter
    {
        if (!LocationMetricsRouter.instance)
        {
            LocationMetricsRouter.instance = new LocationMetricsRouter(LocationMetricsControllerImpl.getInstance(), Enforce);
        }

        return LocationMetricsRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/single/:location_id")
            .all(...LocationMetricsMiddlewares.common.singleMiddlewares)
            .get(...LocationMetricsMiddlewares.fetch.fetchSingleMiddlewares, this.controller.fetchByIdHandler);

        this.route("/:id")
            .all(...LocationMetricsMiddlewares.common.idRouteMiddlewares)
            .get(...LocationMetricsMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchWithFiltersHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
