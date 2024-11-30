import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    CompanyManagementController
} from "@modules/company-management-service/controllers/company/CompanyManagementController";
import {
    CompanyManagementControllerImpl
} from "@modules/company-management-service/controllers/company/impl/CompanyManagementControllerImpl";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    CompanyPermissions
} from "../../../authentication-management-service/authorization/authorize/io/Permissions";

/**
 * Class representing the router for company-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CompanyRouter extends CustomRouter
{
    /**
     * The singleton instance of `CompanyRouter`.
     * */
    private static instance: CompanyRouter;

    /**
     * The controller instance for handling company-related requests.
     */
    private readonly controller: CompanyManagementController;

    /** Creates an instance of `CompanyRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {CompanyManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CompanyManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CompanyRouter.
     *
     * @returns The singleton instance of CompanyRouter.
     */
    public static getInstance(): CompanyRouter
    {
        if (!CompanyRouter.instance)
        {
            CompanyRouter.instance = new CompanyRouter(CompanyManagementControllerImpl.getInstance(), Enforce);
        }

        return CompanyRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(CompanyPermissions.READ_COMPANY, CompanyPermissions.READ_COMPANY_STRICT, CompanyPermissions.READ_COMPANY_SELF), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(CompanyPermissions.CREATE_COMPANY), this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), verifyJwtToken())
            .get(authorize(CompanyPermissions.READ_COMPANY, CompanyPermissions.READ_COMPANY_STRICT, CompanyPermissions.READ_COMPANY_SELF), this.controller.fetchByIdHandler)
            .put(authorize(CompanyPermissions.UPDATE_COMPANY, CompanyPermissions.UPDATE_COMPANY_SELF), this.controller.updateHandler)
            .delete(authorize(CompanyPermissions.DELETE_COMPANY), this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
