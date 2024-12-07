import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    AuthPermissions
} from "@modules/authentication-management-service/authorization/authorize/io/Permissions";
import {
    AuthController
} from "@modules/authentication-management-service/controllers/auth/AuthController";
import {
    AuthControllerImpl
} from "@modules/authentication-management-service/controllers/auth/impl/AuthControllerImpl";
import {
    PasswordRouter
} from "@modules/authentication-management-service/routes/auth/password/PasswordRouter";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for authentication-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class AuthRouter extends CustomRouter
{
    /**
     * The singleton instance of `AuthRouter`.
     * */
    private static instance: AuthRouter;

    /**
     * The controller instance for handling local login-related requests.
     */
    private readonly controller: AuthController;

    /** Creates an instance of `AuthRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {AuthController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: AuthController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use AuthRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of AuthRouter.
     *
     * @returns The singleton instance of AuthRouter.
     */
    public static getInstance(): AuthRouter
    {
        if (!AuthRouter.instance)
        {
            AuthRouter.instance = new AuthRouter(AuthControllerImpl.getInstance(), Enforce);
        }

        return AuthRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/protected")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(AuthControllerImpl.getInstance().afterLoginHandler);

        this.route("/profile")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(AuthPermissions.READ_AUTH_USER, AuthPermissions.READ_AUTH_USER_SELF, AuthPermissions.READ_AUTH_USER_STRICT), this.controller.fetchProfileHandler);

        this.use("/password", PasswordRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
