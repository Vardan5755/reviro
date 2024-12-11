import { InstantiationError } from "@errors/InstantiationError";
import {
    ShippingRouter
} from "@modules/payment-service/routes/shipping/ShippingRouter";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    BillingRouter
} from "source/modules/payment-service/routes/billing/BillingRouter";
import {
    SubscriptionRouter
} from "source/modules/payment-service/routes/subscription/SubscriptionRouter";
import { StripeRouter } from "./stripe/StripeRouter";

/**
 * Class representing the router for payment-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class PaymentRouter extends CustomRouter
{
    /**
     * The singleton instance of `PaymentRouter`.
     * */
    private static instance: PaymentRouter;

    /** Creates an instance of `PaymentRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PaymentRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of PaymentRouter.
     *
     * @returns The singleton instance of PaymentRouter.
     */
    public static getInstance(): PaymentRouter
    {
        if (!PaymentRouter.instance)
        {
            PaymentRouter.instance = new PaymentRouter(Enforce);
        }

        return PaymentRouter.instance;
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
         * Use the `SubscriptionRouter` for handling `/subscription` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/subscription", SubscriptionRouter.getInstance());

        /**
         * Use the `BillingRouter` for handling `/billing` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/billing", BillingRouter.getInstance());

        /**
         * Use the `ShippingRouter` for handling `/shipping` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/shipping", ShippingRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
