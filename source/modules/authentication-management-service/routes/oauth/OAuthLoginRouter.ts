import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    OAuthLoginControllerImpl
} from "@modules/authentication-management-service/controllers/oauth/impl/OAuthLoginControllerImpl";
import {
    OAuthLoginController
} from "@modules/authentication-management-service/controllers/oauth/OAuthLoginController";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for authentication-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class OAuthLoginRouter extends CustomRouter
{
    /**
     * The singleton instance of `OAuthRouter`.
     * */
    private static instance: OAuthLoginRouter;

    /**
     * The controller instance for handling oauth login-related requests.
     */
    private readonly controller: OAuthLoginController;

    /** Creates an instance of `OAuthRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {OAuthLoginController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: OAuthLoginController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use OAuthRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of OAuthRouter.
     *
     * @returns The singleton instance of OAuthRouter.
     */
    public static getInstance(): OAuthLoginRouter
    {
        if (!OAuthLoginRouter.instance)
        {
            OAuthLoginRouter.instance = new OAuthLoginRouter(OAuthLoginControllerImpl.getInstance(), Enforce);
        }

        return OAuthLoginRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET))
            .get(this.controller.oauthLoginHandler);

        this.route("/callback")
            .all(supportedHttpMethods(HttpMethods.GET))
            .get(this.controller.oauthLoginHandler, this.controller.oauthCallbackHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
