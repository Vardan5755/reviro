import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    OAuthControllerImpl
} from "@modules/authentication-management-service/controllers/oauth/impl/OAuthControllerImpl";
import {
    OAuthController
} from "@modules/authentication-management-service/controllers/oauth/OAuthController";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for authentication-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class OAuthRouter extends CustomRouter
{
    /**
     * The singleton instance of `OAuthRouter`.
     * */
    private static instance: OAuthRouter;

    /**
     * The controller instance for handling oauth login-related requests.
     */
    private readonly controller: OAuthController;

    /** Creates an instance of `OAuthRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {OAuthController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: OAuthController, enforce: () => void)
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
    public static getInstance(): OAuthRouter
    {
        if (!OAuthRouter.instance)
        {
            OAuthRouter.instance = new OAuthRouter(OAuthControllerImpl.getInstance(), Enforce);
        }

        return OAuthRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/oauth")
            .all(supportedHttpMethods(HttpMethods.GET))
            .get(this.controller.oauthLoginHandler);

        this.route("/oauth/callback")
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
