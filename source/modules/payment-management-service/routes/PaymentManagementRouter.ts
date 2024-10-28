import { CustomRouter } from "../../../utils/router/CustomRouter";
import { PaymentManagementController } from "../controllers/PaymentManagementController";
import { supportedHttpMethods } from "../../../middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";

/**
 * Class representing the router for payment-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class PaymentManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `PaymentManagementRouter`.
     * */
    private static instance: PaymentManagementRouter;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: PaymentManagementController;

    /** Creates an instance of `PaymentManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {PaymentManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: PaymentManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use PaymentManagementRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of PaymentManagementRouter.
     *
     * @returns The singleton instance of PaymentManagementRouter.
     */
    public static getInstance(): PaymentManagementRouter
    {
        if (!PaymentManagementRouter.instance)
        {
            PaymentManagementRouter.instance = new PaymentManagementRouter(PaymentManagementController.getInstance(), Enforce);
        }

        return PaymentManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     */
    private initializeRoutes(): void
    {
        this.route("/customer")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(this.controller.createStripeCustomer);

        this.route("/charge/customer")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(this.controller.chargeCustomer);

        this.route("/create/subscription")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(this.controller.createStripeSubscription);

        this.route("/cancel/subscription")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(this.controller.cancelStripeSubscription);

        // TODO review later to add middleware for raw.body;
        this.route("/webhook")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(this.controller.handleStripeWebhook);

        this.route("/payment-method")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(this.controller.addPaymentMethod);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(this.controller.getStripeCustomer);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
