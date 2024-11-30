import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    SubscriptionsPermissions
} from "../../../authentication-management-service/authorization/authorize/io/Permissions";
import {
    SubscriptionManagementControllerImpl
} from "../../controllers/subscription/impl/SubscriptionManagementControllerImpl";
import {
    SubscriptionManagementController
} from "../../controllers/subscription/SubscriptionManagementController";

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
     * The controller instance for handling subscription-related requests.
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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use SubscriptionManagementController.getInstance() instead of new.");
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
            SubscriptionManagementRouter.instance = new SubscriptionManagementRouter(SubscriptionManagementControllerImpl.getInstance(), Enforce);
        }

        return SubscriptionManagementRouter.instance;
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
