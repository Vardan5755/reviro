import { CustomRouter } from "../../../utils/router/CustomRouter";
import {
    PaymentManagementControllerImpl
} from "../controllers/impl/PaymentManagementControllerImpl";
import {
    supportedHttpMethods
} from "../../../common/middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import {
    PaymentManagementController
} from "../controllers/PaymentManagementController";
import {
    JWT
} from "../../authentication-management-service/authorization/verify/jwt/JWT";
import { authorize } from "../../../common/middleware/AuthorizeMiddlewate";
import {
    PaymentPermissions
} from "../../authentication-management-service/authorization/authorize/io/Permissions";
import express from "express";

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
            PaymentManagementRouter.instance = new PaymentManagementRouter(PaymentManagementControllerImpl.getInstance(), Enforce);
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
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(PaymentPermissions.CREATE_STRIPE_CUSTOMER), this.controller.createStripeCustomer);

        this.route("/charge/customer")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(PaymentPermissions.CHARGE_STRIPE_CUSTOMER), this.controller.chargeCustomer);

        this.route("/create/subscription")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(PaymentPermissions.CREATE_STRIPE_SUBSCRIPTION), this.controller.createStripeSubscription);

        this.route("/cancel/subscription")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(PaymentPermissions.CANCEL_STRIPE_SUBSCRIPTION), this.controller.cancelStripeSubscription);

        // TODO review later to add middleware for raw.body;
        this.route("/webhook")
            .all(supportedHttpMethods(HttpMethods.POST), express.raw({ type: "application/json" }))
            .post(this.controller.handleWebhook);

        this.route("/payment-method")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(PaymentPermissions.ADD_PAYMENT_METHOD), this.controller.addPaymentMethod);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(authorize(PaymentPermissions.READ_STRIPE_CUSTOMER, PaymentPermissions.READ_STRIPE_CUSTOMER_SELF), this.controller.getStripeCustomer);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
