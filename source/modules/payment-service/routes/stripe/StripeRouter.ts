import { authenticatePublicApiKey, authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import { PaymentPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { StripeControllerImpl } from "@modules/payment-service/controllers/stripe/impl/StripeControllerImpl";
import { StripeController } from "@modules/payment-service/controllers/stripe/StripeController";
import { StripeMiddlewares } from "@modules/payment-service/routes/stripe/io/StripeMiddlewares";
import { StripeSelfRouter } from "@modules/payment-service/routes/stripe/StripeSelfRouter";
import { StripeWebhookRouter } from "@modules/payment-service/routes/stripe/StripeWebhookRouter";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import { ApiKeyHeader } from "@common/io/enum/IApiKeys";
import dotenv from "dotenv";

dotenv.config();

/**
 * Class representing the router for payment-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class StripeRouter extends CustomRouter
{
    /**
     * The singleton instance of `StripeRouter`.
     * */
    private static instance: StripeRouter;

    /**
     * The controller instance for handling payment-related requests.
     */
    private readonly controller: StripeController;

    /**
     * Creates an instance of `StripeRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {StripeController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: StripeController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of StripeRouter.
     *
     * @returns The singleton instance of StripeRouter.
     */
    public static getInstance(): StripeRouter
    {
        if (!StripeRouter.instance)
        {
            StripeRouter.instance = new StripeRouter(StripeControllerImpl.getInstance(), Enforce);
        }

        return StripeRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        // TODO: Refactor to use StripeMiddlewares later on.
        this.route("/unsubscribe")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(authorize(PaymentPermissions.CANCEL_STRIPE_SUBSCRIPTION), this.controller.cancelStripeSubscriptionHandler);

        this.route("/prices")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(PaymentPermissions.READ_STRIPE_PRICE, PaymentPermissions.READ_STRIPE_PRICE_SELF), this.controller.getPricesHandler);

        this.route("/product/:product_id/prices")
            .all(supportedHttpMethods(HttpMethods.GET), authenticatePublicApiKey(process.env.PUBLIC_API_KEY, ApiKeyHeader.X_API_KEY))
            .get(this.controller.getProductPricesHandler);

        this.route("/invoice/:stripe_customer_id")
            .all(...StripeMiddlewares.common.fetchInvoicesByStripeId)
            .get(...StripeMiddlewares.fetch.fetchInvoicesByStripeId, this.controller.fetchInvoicesHandler);

        this.route("/payment-method/:id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(PaymentPermissions.ADD_PAYMENT_METHOD), this.controller.addPaymentMethodHandler);

        this.route("/customer/:id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(PaymentPermissions.READ_STRIPE_CUSTOMER, PaymentPermissions.READ_STRIPE_CUSTOMER_SELF), this.controller.getStripeCustomerHandler);


        /**
         * Use the `StripeWebhookRouter` for handling `/webhook` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/webhook", StripeWebhookRouter.getInstance());

        /**
         * Use the `StripeSelfRouter` for handling `/self` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/self", StripeSelfRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
