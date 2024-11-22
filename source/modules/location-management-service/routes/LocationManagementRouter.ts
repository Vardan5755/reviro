import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    LocationManagementControllerImpl
} from "source/modules/location-management-service/controllers/impl/LocationManagementControllerImpl";
import {
    LocationPermissions
} from "../../authentication-management-service/authorization/authorize/io/Permissions";
import {
    LocationManagementController
} from "../controllers/LocationManagementController";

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

    /**
     * The controller instance for handling location-related requests.
     */
    private readonly controller: LocationManagementController;

    /** Creates an instance of `LocationManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {LocationManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: LocationManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocationManagementRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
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
            LocationManagementRouter.instance = new LocationManagementRouter(LocationManagementControllerImpl.getInstance(), Enforce);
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
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(LocationPermissions.READ_LOCATION, LocationPermissions.READ_LOCATION_STRICT), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(LocationPermissions.CREATE_LOCATION), this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), verifyJwtToken())
            .get(authorize(LocationPermissions.READ_LOCATION, LocationPermissions.READ_LOCATION_STRICT, LocationPermissions.READ_LOCATION_SELF), this.controller.fetchByIdHandler)
            .put(authorize(LocationPermissions.UPDATE_LOCATION, LocationPermissions.UPDATE_LOCATION_SELF), this.controller.updateHandler)
            .delete(authorize(LocationPermissions.DELETE_LOCATION), this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
