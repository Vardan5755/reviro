import { InstantiationError } from "@errors/InstantiationError";
import {
    CompanyRouter
} from "@modules/company-management-service/routes/company/CompanyRouter";
import {
    CompanyMetricsRouter
} from "@modules/company-management-service/routes/metrics/CompanyMetricsRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for company-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CompanyManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `CompanyManagementRouter`.
     * */
    private static instance: CompanyManagementRouter;

    /** Creates an instance of `CompanyManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyManagementRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CompanyManagementRouter.
     *
     * @returns The singleton instance of CompanyManagementRouter.
     */
    public static getInstance(): CompanyManagementRouter
    {
        if (!CompanyManagementRouter.instance)
        {
            CompanyManagementRouter.instance = new CompanyManagementRouter(Enforce);
        }

        return CompanyManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `CompanyRouter` for handling `/` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/", CompanyRouter.getInstance());

        /**
         * Use the `CompanyMetricsRouter` for handling `/metrics` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/metrics", CompanyMetricsRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
