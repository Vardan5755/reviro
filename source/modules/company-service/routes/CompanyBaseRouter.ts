import { InstantiationError } from "@errors/InstantiationError";
import {
    CompanyRouter
} from "@modules/company-service/routes/company/CompanyRouter";
import {
    CompanyMetricsRouter
} from "@modules/company-service/routes/metrics/CompanyMetricsRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for company-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CompanyBaseRouter extends CustomRouter
{
    /**
     * The singleton instance of `CompanyBaseRouter`.
     * */
    private static instance: CompanyBaseRouter;

    /**
     * Creates an instance of `CompanyBaseRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyBaseRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CompanyBaseRouter.
     *
     * @returns The singleton instance of CompanyBaseRouter.
     */
    public static getInstance(): CompanyBaseRouter
    {
        if (!CompanyBaseRouter.instance)
        {
            CompanyBaseRouter.instance = new CompanyBaseRouter(Enforce);
        }

        return CompanyBaseRouter.instance;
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
