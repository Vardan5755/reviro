import { InstantiationError } from "@errors/InstantiationError";
import {
    LocationRouter
} from "@modules/location-management-service/routes/location/LocationRouter";
import {
    LocationMetricsRouter
} from "@modules/location-management-service/routes/metrics/LocationMetricsRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for location-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class LocationManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `LocationManagementRouter`.
     * */
    private static instance: LocationManagementRouter;

    /** Creates an instance of `LocationManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationManagementRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of LocationManagementRouter.
     *
     * @returns The singleton instance of LocationManagementRouter.
     */
    public static getInstance(): LocationManagementRouter
    {
        if (!LocationManagementRouter.instance)
        {
            LocationManagementRouter.instance = new LocationManagementRouter(Enforce);
        }

        return LocationManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `CompanyRouter` for handling `/` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/", LocationRouter.getInstance());

        /**
         * Use the `CompanyMetricsRouter` for handling `/metrics` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/metrics", LocationMetricsRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
