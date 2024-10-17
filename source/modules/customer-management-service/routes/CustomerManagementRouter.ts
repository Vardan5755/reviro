import { CustomRouter } from "../../../utils/router/CustomRouter";
import { CustomerManagementController } from "../controllers/CustomerManagementController";
import { supportedHttpMethods } from "../../../middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import { JWT } from "../../../utils/jwt/JWT";

/**
 * Class representing the router for customer-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CustomerManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `CustomerManagementRouter`.
     * */
    private static instance: CustomerManagementRouter;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: CustomerManagementController;

    /** Creates an instance of `CustomerManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {CustomerManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CustomerManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use CustomerManagementRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CustomerManagementRouter.
     *
     * @returns The singleton instance of CustomerManagementRouter.
     */
    public static getInstance(): CustomerManagementRouter
    {
        if (!CustomerManagementRouter.instance)
        {
            CustomerManagementRouter.instance = new CustomerManagementRouter(CustomerManagementController.getInstance(), Enforce);
        }

        return CustomerManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(this.controller.getCustomersHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(this.controller.createCustomerHandler);

        this.route("/onboard")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(this.controller.onboardCustomerHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(this.controller.getCustomerByIdHandler)
            .put(this.controller.updateCustomerHandler)
            .delete(this.controller.deleteCustomerHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
