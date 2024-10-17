import { CustomRouter } from "../../../utils/router/CustomRouter";
import { UserManagementController } from "../controllers/UserManagementController";
import { supportedHttpMethods } from "../../../middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import { JWT } from "../../../utils/jwt/JWT";

/**
 * Class representing the router for user-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class UserManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `UserManagementRouter`.
     * */
    private static instance: UserManagementRouter;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: UserManagementController;

    /** Creates an instance of `UserManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {UserManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: UserManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use UserManagementRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of UserManagementRouter.
     *
     * @returns The singleton instance of UserManagementRouter.
     */
    public static getInstance(): UserManagementRouter
    {
        if (!UserManagementRouter.instance)
        {
            UserManagementRouter.instance = new UserManagementRouter(UserManagementController.getInstance(), Enforce);
        }

        return UserManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(this.controller.getUsersHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(this.controller.createUserHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(this.controller.getUserByIdHandler)
            .put(this.controller.updateUserHandler)
            .delete(this.controller.deleteUserHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
