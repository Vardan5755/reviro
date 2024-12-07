import { verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    AuthController
} from "@modules/authentication-management-service/controllers/auth/AuthController";
import {
    AuthControllerImpl
} from "@modules/authentication-management-service/controllers/auth/impl/AuthControllerImpl";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for authentication-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class PasswordRouter extends CustomRouter
{
    /**
     * The singleton instance of `PasswordRouter`.
     * */
    private static instance: PasswordRouter;

    /**
     * The controller instance for handling local login-related requests.
     */
    private readonly controller: AuthController;

    /** Creates an instance of `PasswordRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {AuthController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: AuthController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PasswordRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of PasswordRouter.
     *
     * @returns The singleton instance of PasswordRouter.
     */
    public static getInstance(): PasswordRouter
    {
        if (!PasswordRouter.instance)
        {
            PasswordRouter.instance = new PasswordRouter(AuthControllerImpl.getInstance(), Enforce);
        }

        return PasswordRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/refresh")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken(true))
            .post(this.controller.refreshJwtTokenHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(this.controller.createHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
