import { CustomRouter } from "../../../utils/router/CustomRouter";
import { supportedHttpMethods } from "../../../middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import { AuthManagementController } from "../controllers/AuthManagementController";
import passport from "passport";
import { JWT } from "../../../utils/jwt/JWT";

/**
 * Class representing the router for authentication-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class AuthManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `AuthManagementRouter`.
     * */
    private static instance: AuthManagementRouter;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: AuthManagementController;

    /** Creates an instance of `AuthManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {AuthManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: AuthManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use AuthManagementRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of AuthManagementRouter.
     *
     * @returns The singleton instance of AuthManagementRouter.
     */
    public static getInstance(): AuthManagementRouter
    {
        if (!AuthManagementRouter.instance)
        {
            AuthManagementRouter.instance = new AuthManagementRouter(AuthManagementController.getInstance(), Enforce);
        }

        return AuthManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     */
    private initializeRoutes(): void
    {
        this.route("/login")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(passport.authenticate("local", { session: false }), this.controller.loginHandler);

        this.route("/logout")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(this.controller.logoutHandler);

        this.route("/google")
            .all(supportedHttpMethods(HttpMethods.GET))
            .get(passport.authenticate("google", {
                scope: [
                    "profile",
                    "email"
                ]
            }));

        this.route("/google/callback")
            .all(supportedHttpMethods(HttpMethods.GET))
            .get(passport.authenticate("google"), this.controller.googleSSOCallback);

        this.route("/user/profile")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(this.controller.getUserProfile);

        this.route("/customer/profile")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(this.controller.getCustomerProfile);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
