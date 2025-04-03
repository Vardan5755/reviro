import { InstantiationError } from "@errors/InstantiationError";
import {
    ItemRouter
} from "@modules/fulfillment-service/routes/item/ItemRouter";
import {
    PartnerRouter
} from "@modules/fulfillment-service/routes/partner/PartnerRouter";
import {
    OrderRouter
} from "@modules/fulfillment-service/routes/order/OrderRouter";
import { CustomRouter } from "@utils/router/CustomRouter";
import { CustomerOrderRouter } from "@modules/fulfillment-service/routes/customer-order/CustomerOrderRouter";

/**
 * Class representing the router for fulfillment-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class FulfillmentBaseRouter extends CustomRouter
{
    /**
     * The singleton instance of `FulfillmentBaseRouter`.
     * */
    private static instance: FulfillmentBaseRouter;

    /**
     * Creates an instance of `FulfillmentBaseRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use FulfillmentBaseRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of FulfillmentBaseRouter.
     *
     * @returns The singleton instance of FulfillmentBaseRouter.
     */
    public static getInstance(): FulfillmentBaseRouter
    {
        if (!FulfillmentBaseRouter.instance)
        {
            FulfillmentBaseRouter.instance = new FulfillmentBaseRouter(Enforce);
        }

        return FulfillmentBaseRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `ItemRouter` for handling `/item` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/item", ItemRouter.getInstance());

        /**
         * Use the `PartnerRouter` for handling `/partner` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/partner", PartnerRouter.getInstance());

        /**
         * Use the `OrderRouter` for handling `/order` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/order", OrderRouter.getInstance());

        /**
         * Use the `CustomerOrderRouter` for handling `/customer-order` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/customer-order", CustomerOrderRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
