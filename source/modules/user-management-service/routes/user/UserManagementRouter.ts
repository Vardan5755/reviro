import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    UserPermissions
} from "@modules/authentication-management-service/authorization/authorize/io/Permissions";
import {
    UserManagementControllerImpl
} from "@modules/user-management-service/controllers/user/impl/UserManagementControllerImpl";
import {
    UserManagementController
} from "@modules/user-management-service/controllers/user/UserManagementController";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for user-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class UserManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `UserManagementRouter`.
     */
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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserManagementRouter.getInstance() instead of new.");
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
            UserManagementRouter.instance = new UserManagementRouter(UserManagementControllerImpl.getInstance(), Enforce);
        }

        return UserManagementRouter.instance;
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
            .get(authorize(UserPermissions.READ_USER, UserPermissions.READ_USER_STRICT, UserPermissions.READ_USER_SELF), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(UserPermissions.CREATE_USER), this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), verifyJwtToken())
            .get(authorize(UserPermissions.READ_USER, UserPermissions.READ_USER_STRICT, UserPermissions.READ_USER_SELF), this.controller.fetchByIdHandler)
            .put(authorize(UserPermissions.UPDATE_USER, UserPermissions.UPDATE_USER_SELF), this.controller.updateHandler)
            .delete(authorize(UserPermissions.DELETE_USER), this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
