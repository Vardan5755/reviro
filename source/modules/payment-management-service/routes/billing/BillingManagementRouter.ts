import { CustomRouter } from "../../../../utils/router/CustomRouter";
import {
    BillingManagementControllerImpl
} from "../../controllers/billing/impl/BillingManagementControllerImpl";
import { HttpMethods } from "../../../../utils/http/HttpMethods";
import {
    supportedHttpMethods
} from "../../../../common/middleware/CommonMiddleware";
import {
    JWT
} from "../../../authentication-management-service/authorization/verify/jwt/JWT";
import {
    BillingManagementController
} from "../../controllers/billing/BillingManagementController";
import { InstantiationError } from "../../../../errors/InstantiationError";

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
     * The controller instance for handling user-related requests.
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
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .get(this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(this.controller.fetchByIdHandler)
            .put(this.controller.updateHandler)
            .delete(this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
