import { CustomRouter } from "../../utils/router/CustomRouter";
import {
    CustomerManagementRouter
} from "../../modules/customer-management-service/routes/CustomerManagementRouter";
import {
    PaymentManagementRouter
} from "../../modules/payment-management-service/routes/PaymentManagementRouter";
import {
    AuthManagementRouter
} from "../../modules/authentication-management-service/routes/AuthManagementRouter";
import {
    CompanyManagementRouter
} from "../../modules/company-management-service/routes/CompanyManagementRouter";
import {
    LocationManagementRouter
} from "../../modules/location-management-service/routes/LocationManagementRouter";
import {
    ReviewManagementRouter
} from "../../modules/review-management-service/routes/ReviewManagementRouter";
import {
    UserManagementRouter
} from "../../modules/user-management-service/routes/UserManagementRouter";
import {
    SubscriptionManagementRouter
} from "../../modules/payment-management-service/routes/SubscriptionManagementRouter";
import {
    NgoManagementRouter
} from "../../modules/ngo-management-service/routes/NgoManagementRouter";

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
         * Use the `CustomerManagementRouter` for handling `/customer` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/customer", CustomerManagementRouter.getInstance());

        /**
         * Use the `UserManagementRouter` for handling `/user` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/user", UserManagementRouter.getInstance());

        /**
         * Use the `PaymentManagementRouter` for handling `/payment` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/payment", PaymentManagementRouter.getInstance());

        /**
         * Use the `AuthManagementRouter` for handling `/auth` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/auth", AuthManagementRouter.getInstance());

        /**
         * Use the `CompanyManagementRouter` for handling `/company` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/company", CompanyManagementRouter.getInstance());

        /**
         * Use the `LocationManagementRouter` for handling `/location` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/location", LocationManagementRouter.getInstance());

        /**
         * Use the `ReviewManagementRouter` for handling `/review` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/review", ReviewManagementRouter.getInstance());

        /**
         * Use the `SubscriptionManagementRouter` for handling `/subscription` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/subscription", SubscriptionManagementRouter.getInstance());

        /**
         * Use the `NgoManagementRouter` for handling `/ngo` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */

        this.use("/ngo", NgoManagementRouter.getInstance());
    }
}
