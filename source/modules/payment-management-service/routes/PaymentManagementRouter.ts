import { InstantiationError } from "@errors/InstantiationError";
import {
    ShippingManagementRouter
} from "@modules/payment-management-service/routes/shipping/ShippingManagementRouter";
import { CustomRouter } from "@utils/router/CustomRouter";
import { BillingManagementRouter } from "./billing/BillingManagementRouter";
import { StripeRouter } from "./stripe/StripeRouter";
import {
    SubscriptionManagementRouter
} from "./subscription/SubscriptionManagementRouter";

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

    /** Creates an instance of `PaymentManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PaymentManagementRouter.getInstance() instead of new.");
        }

        super();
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
            PaymentManagementRouter.instance = new PaymentManagementRouter(Enforce);
        }

        return PaymentManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `StripeRouter` for handling `/stripe` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/stripe", StripeRouter.getInstance());

        /**
         * Use the `SubscriptionManagementRouter` for handling `/subscription` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/subscription", SubscriptionManagementRouter.getInstance());

        /**
         * Use the `BillingManagementRouter` for handling `/billing` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/billing", BillingManagementRouter.getInstance());

        /**
         * Use the `ShippingManagementRouter` for handling `/shipping` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/shipping", ShippingManagementRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
