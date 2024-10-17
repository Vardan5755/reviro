import { CustomRouter } from "../../../utils/router/CustomRouter";
import { LocationManagementController } from "../controllers/LocationManagementController";
import { supportedHttpMethods } from "../../../middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import { JWT } from "../../../utils/jwt/JWT";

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
     * The controller instance for handling user-related requests.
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
            throw new Error("Error: Instantiation failed: Use LocationManagementRouter.getInstance() instead of new.");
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
            LocationManagementRouter.instance = new LocationManagementRouter(LocationManagementController.getInstance(), Enforce);
        }

        return LocationManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(this.controller.getLocationHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(this.controller.createLocationHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(this.controller.getLocationByIdHandler)
            .put(this.controller.updateLocationHandler)
            .delete(this.controller.deleteLocationHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
