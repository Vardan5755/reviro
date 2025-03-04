import { InstantiationError } from "@errors/InstantiationError";
import {
    StripeControllerSelfImpl
} from "@modules/payment-service/controllers/stripe/impl/StripeControllerSelfImpl";
import {
    StripeControllerSelf
} from "@modules/payment-service/controllers/stripe/StripeControllerSelf";
import {
    StripeMiddlewares
} from "@modules/payment-service/routes/stripe/io/StripeMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for self-payment related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class StripeSelfRouter extends CustomRouter
{
    /**
     * The singleton instance of `StripeSelfRouter`.
     * */
    private static instance: StripeSelfRouter;

    /**
     * The controller instance for handling payment-related requests.
     */
    private readonly controller: StripeControllerSelf;

    /**
     * Creates an instance of `StripeSelfRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {StripeControllerSelf} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: StripeControllerSelf, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeSelfRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of StripeSelfRouter.
     *
     * @returns The singleton instance of StripeSelfRouter.
     */
    public static getInstance(): StripeSelfRouter
    {
        if (!StripeSelfRouter.instance)
        {
            StripeSelfRouter.instance = new StripeSelfRouter(StripeControllerSelfImpl.getInstance(), Enforce);
        }

        return StripeSelfRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/checkout-session")
            .all(...StripeMiddlewares.common.createCheckoutSession)
            .post(...StripeMiddlewares.create.createCheckoutSession, this.controller.createStripeCheckoutSessionHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
