import { CustomRouter } from "../utils/router/CustomRouter";
import { CustomerManagementRouter } from "../modules/customer-management-service/routes/CustomerManagementRouter";
import { PaymentManagementRouter } from "../modules/payment-management-service/routes/PaymentManagementRouter";
import { AuthManagementRouter } from "../modules/authentication-management-service/routes/AuthManagementRouter";

/**
 * Class representing the API router.
 * Extends the `CustomRouter` to define API routes.
 */
export class ApiRouter extends CustomRouter
{
    /**
     * Creates an instance of `ApiRouter`.
     * Initializes the router wit all endpoint.
     */
    constructor()
    {
        super();

        /**
         * Use the `CustomerManagementRouter` for handling `/customers` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/customers", CustomerManagementRouter.getInstance());

        /**
         * Use the `PaymentManagementRouter` for handling `/payments` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/payments", PaymentManagementRouter.getInstance());

        /**
         * Use the `AuthManagementRouter` for handling `/auth` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/auth", AuthManagementRouter.getInstance());
    }
}
