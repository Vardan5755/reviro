import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    SubscriptionsPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    SubscriptionControllerImpl
} from "source/modules/payment-service/controllers/subscription/impl/SubscriptionControllerImpl";
import {
    SubscriptionController
} from "source/modules/payment-service/controllers/subscription/SubscriptionController";

/**
 * Class representing the router for subscription-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class SubscriptionRouter extends CustomRouter
{
    /**
     * The singleton instance of `SubscriptionRouter`.
     * */
    private static instance: SubscriptionRouter;

    /**
     * The controller instance for handling subscription-related requests.
     */
    private readonly controller: SubscriptionController;

    /** Creates an instance of `SubscriptionRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {SubscriptionController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: SubscriptionController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use SubscriptionController.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of SubscriptionRouter.
     *
     * @returns The singleton instance of SubscriptionRouter.
     */
    public static getInstance(): SubscriptionRouter
    {
        if (!SubscriptionRouter.instance)
        {
            SubscriptionRouter.instance = new SubscriptionRouter(SubscriptionControllerImpl.getInstance(), Enforce);
        }

        return SubscriptionRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(SubscriptionsPermissions.READ_SUBSCRIPTION, SubscriptionsPermissions.READ_SUBSCRIPTION_STRICT, SubscriptionsPermissions.READ_SUBSCRIPTION_SELF), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(SubscriptionsPermissions.CREATE_SUBSCRIPTION), this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), verifyJwtToken())
            .get(authorize(SubscriptionsPermissions.READ_SUBSCRIPTION, SubscriptionsPermissions.READ_SUBSCRIPTION_SELF, SubscriptionsPermissions.READ_SUBSCRIPTION_STRICT), this.controller.fetchByIdHandler)
            .put(authorize(SubscriptionsPermissions.UPDATE_SUBSCRIPTION, SubscriptionsPermissions.UPDATE_SUBSCRIPTION_SELF), this.controller.updateHandler)
            .delete(authorize(SubscriptionsPermissions.DELETE_SUBSCRIPTION), this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
