import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import express from "express";
import {
    PaymentPermissions
} from "../../../authentication-management-service/authorization/authorize/io/Permissions";
import {
    StripeManagementControllerImpl
} from "../../controllers/stripe/impl/StripeManagementControllerImpl";
import {
    StripeManagementController
} from "../../controllers/stripe/StripeManagementController";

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
    private readonly controller: StripeManagementController;

    /** Creates an instance of `StripeRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {StripeManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: StripeManagementController, enforce: () => void)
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
            StripeRouter.instance = new StripeRouter(StripeManagementControllerImpl.getInstance(), Enforce);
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
        this.route("/onboard")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(PaymentPermissions.CREATE_STRIPE_CUSTOMER), this.controller.createStripeCustomer);

        this.route("/subscribe")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(authorize(PaymentPermissions.CREATE_STRIPE_SUBSCRIPTION), this.controller.createStripeSubscription);

        this.route("/unsubscribe")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(authorize(PaymentPermissions.CANCEL_STRIPE_SUBSCRIPTION), this.controller.cancelStripeSubscription);

        this.route("/charge")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(PaymentPermissions.CHARGE_STRIPE_CUSTOMER), this.controller.chargeCustomer);

        this.route("/payment-method")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(PaymentPermissions.ADD_PAYMENT_METHOD), this.controller.addPaymentMethod);

        // TODO review later to add middleware for raw.body;
        this.route("/webhook")
            .all(supportedHttpMethods(HttpMethods.POST), express.raw({ type: "application/json" }))
            .post(this.controller.handleWebhook);

        this.route("/customer/:id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(PaymentPermissions.READ_STRIPE_CUSTOMER, PaymentPermissions.READ_STRIPE_CUSTOMER_SELF), this.controller.getStripeCustomer);

        this.route("/prices")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(PaymentPermissions.READ_STRIPE_PRICE, PaymentPermissions.READ_STRIPE_PRICE_SELF), this.controller.getPrices);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
