import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    CompanyPermissions
} from "@modules/authentication-management-service/authorization/authorize/io/Permissions";
import {
    CompanyMetricsController
} from "@modules/company-management-service/controllers/metrics/CompanyMetricsController";
import {
    CompanyMetricsControllerImpl
} from "@modules/company-management-service/controllers/metrics/impl/CompanyMetricsControllerImpl";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for company metrics-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CompanyMetricsRouter extends CustomRouter
{
    /**
     * The singleton instance of `CompanyMetricsRouter`.
     * */
    private static instance: CompanyMetricsRouter;

    /**
     * The controller instance for handling company-related requests.
     */
    private readonly controller: CompanyMetricsController;

    /** Creates an instance of `CompanyMetricsRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {CompanyMetricsController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CompanyMetricsController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyMetricsRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CompanyMetricsRouter.
     *
     * @returns The singleton instance of CompanyMetricsRouter.
     */
    public static getInstance(): CompanyMetricsRouter
    {
        if (!CompanyMetricsRouter.instance)
        {
            CompanyMetricsRouter.instance = new CompanyMetricsRouter(CompanyMetricsControllerImpl.getInstance(), Enforce);
        }

        return CompanyMetricsRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/customer/:id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(CompanyPermissions.READ_COMPANY, CompanyPermissions.READ_COMPANY_STRICT, CompanyPermissions.READ_COMPANY_SELF), this.controller.fetchCustomerMetricsHandler);

        this.route("/single/:company_id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(CompanyPermissions.READ_COMPANY, CompanyPermissions.READ_COMPANY_STRICT, CompanyPermissions.READ_COMPANY_SELF), this.controller.fetchByIdHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(CompanyPermissions.READ_COMPANY, CompanyPermissions.READ_COMPANY_STRICT, CompanyPermissions.READ_COMPANY_SELF), this.controller.fetchWithFiltersHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
