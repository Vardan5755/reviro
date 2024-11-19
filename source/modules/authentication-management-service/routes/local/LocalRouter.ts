import { verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    LocalControllerImpl
} from "@modules/authentication-management-service/controllers/local/impl/LocalControllerImpl";
import {
    LocalController
} from "@modules/authentication-management-service/controllers/local/LocalController";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for authentication-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class LocalRouter extends CustomRouter
{
    /**
     * The singleton instance of `LocalRouter`.
     * */
    private static instance: LocalRouter;

    /**
     * The controller instance for handling local login-related requests.
     */
    private readonly controller: LocalController;

    /** Creates an instance of `LocalRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {LocalController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: LocalController, enforce: () => void)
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
    public static getInstance(): LocalRouter
    {
        if (!LocalRouter.instance)
        {
            LocalRouter.instance = new LocalRouter(LocalControllerImpl.getInstance(), Enforce);
        }

        return LocalRouter.instance;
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
