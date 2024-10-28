import { CustomRouter } from "../../../utils/router/CustomRouter";
import { SubscriptionManagementController } from "../controllers/SubscriptionManagementController";
import { supportedHttpMethods } from "../../../middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import { JWT } from "../../../utils/jwt/JWT";

/**
 * Class representing the router for subscription-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class SubscriptionManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `SubscriptionManagementRouter`.
     * */
    private static instance: SubscriptionManagementRouter;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: SubscriptionManagementController;

    /** Creates an instance of `SubscriptionManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {SubscriptionManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: SubscriptionManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use SubscriptionManagementController.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of SubscriptionManagementRouter.
     *
     * @returns The singleton instance of SubscriptionManagementRouter.
     */
    public static getInstance(): SubscriptionManagementRouter
    {
        if (!SubscriptionManagementRouter.instance)
        {
            SubscriptionManagementRouter.instance = new SubscriptionManagementRouter(SubscriptionManagementController.getInstance(), Enforce);
        }

        return SubscriptionManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .get(this.controller.createSubscription);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(this.controller.getSubscriptionById)
            .put(this.controller.updateSubscription)
            .delete(this.controller.deleteSubscription);

        this.route("/location/:id")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(this.controller.getSubscriptionByLocationId);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
