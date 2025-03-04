import { InstantiationError } from "@errors/InstantiationError";
import {
    LocationRouter
} from "@modules/location-service/routes/location/LocationRouter";
import {
    LocationMetricsRouter
} from "@modules/location-service/routes/metrics/LocationMetricsRouter";
import {
    TemplateRouter
} from "@modules/location-service/routes/template/TemplateRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for location-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class LocationBaseRouter extends CustomRouter
{
    /**
     * The singleton instance of `LocationBaseRouter`.
     * */
    private static instance: LocationBaseRouter;

    /**
     * Creates an instance of `LocationBaseRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationBaseRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of LocationBaseRouter.
     *
     * @returns The singleton instance of LocationBaseRouter.
     */
    public static getInstance(): LocationBaseRouter
    {
        if (!LocationBaseRouter.instance)
        {
            LocationBaseRouter.instance = new LocationBaseRouter(Enforce);
        }

        return LocationBaseRouter.instance;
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

        /**
         * Use the `TemplateRouter` for handling `/template` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/template", TemplateRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
