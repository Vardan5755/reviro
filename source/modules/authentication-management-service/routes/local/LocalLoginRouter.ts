import { verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    LocalLoginControllerImpl
} from "@modules/authentication-management-service/controllers/local/impl/LocalLoginControllerImpl";
import {
    LocalLoginController
} from "@modules/authentication-management-service/controllers/local/LocalLoginController";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for authentication-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class LocalLoginRouter extends CustomRouter
{
    /**
     * The singleton instance of `LocalRouter`.
     * */
    private static instance: LocalLoginRouter;

    /**
     * The controller instance for handling local login-related requests.
     */
    private readonly controller: LocalLoginController;

    /** Creates an instance of `LocalRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {LocalLoginController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: LocalLoginController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use LocalRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of LocalRouter.
     *
     * @returns The singleton instance of LocalRouter.
     */
    public static getInstance(): LocalLoginRouter
    {
        if (!LocalLoginRouter.instance)
        {
            LocalLoginRouter.instance = new LocalLoginRouter(LocalLoginControllerImpl.getInstance(), Enforce);
        }

        return LocalLoginRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/login")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(this.controller.loginAuthHandler, this.controller.loginHandler);

        this.route("/logout")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(this.controller.logoutHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
