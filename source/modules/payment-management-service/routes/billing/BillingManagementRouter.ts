import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    BillingPermissions
} from "@modules/authentication-management-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    BillingManagementController
} from "../../controllers/billing/BillingManagementController";
import {
    BillingManagementControllerImpl
} from "../../controllers/billing/impl/BillingManagementControllerImpl";

/**
 * Class representing the router for billing-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class BillingManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `BillingManagementRouter`.
     * */
    private static instance: BillingManagementRouter;

    /**
     * The controller instance for handling billing-related requests.
     */
    private readonly controller: BillingManagementController;

    /** Creates an instance of `BillingManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {BillingManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: BillingManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use BillingManagementController.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of BillingManagementRouter.
     *
     * @returns The singleton instance of BillingManagementRouter.
     */
    public static getInstance(): BillingManagementRouter
    {
        if (!BillingManagementRouter.instance)
        {
            BillingManagementRouter.instance = new BillingManagementRouter(BillingManagementControllerImpl.getInstance(), Enforce);
        }

        return BillingManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(BillingPermissions.READ_BILLING, BillingPermissions.READ_BILLING_STRICT, BillingPermissions.READ_BILLING_SELF), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .get(authorize(BillingPermissions.CREATE_BILLING), this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), verifyJwtToken())
            .get(authorize(BillingPermissions.READ_BILLING, BillingPermissions.READ_BILLING_STRICT, BillingPermissions.READ_BILLING_SELF), this.controller.fetchByIdHandler)
            .put(authorize(BillingPermissions.UPDATE_BILLING, BillingPermissions.UPDATE_BILLING_SELF), this.controller.updateHandler)
            .delete(authorize(BillingPermissions.DELETE_BILLING), this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
