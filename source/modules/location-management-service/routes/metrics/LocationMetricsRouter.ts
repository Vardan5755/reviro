import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    LocationPermissions
} from "@modules/authentication-management-service/authorization/authorize/io/Permissions";
import {
    LocationMetricsControllerImpl
} from "@modules/location-management-service/controllers/metrics/impl/LocationMetricsControllerImpl";
import {
    LocationMetricsController
} from "@modules/location-management-service/controllers/metrics/LocationMetricsController";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for company metrics-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class LocationMetricsRouter extends CustomRouter
{
    /**
     * The singleton instance of `LocationMetricsRouter`.
     * */
    private static instance: LocationMetricsRouter;

    /**
     * The controller instance for handling company-related requests.
     */
    private readonly controller: LocationMetricsController;

    /** Creates an instance of `LocationMetricsRouter`.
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
        this.route("/:company_id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(LocationPermissions.READ_LOCATION, LocationPermissions.READ_LOCATION_STRICT, LocationPermissions.READ_LOCATION_SELF), this.controller.calculateCompanyMetricsHandler);

        this.route("/single/:location_id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(LocationPermissions.READ_LOCATION, LocationPermissions.READ_LOCATION_STRICT, LocationPermissions.READ_LOCATION_SELF), this.controller.fetchByIdHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
