import { CustomRouter } from "../../../utils/router/CustomRouter";
import {
    CompanyManagementControllerImpl
} from "../controllers/impl/CompanyManagementControllerImpl";
import {
    supportedHttpMethods
} from "../../../common/middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import {
    JWT
} from "../../authentication-management-service/authorization/verify/jwt/JWT";
import { authorize } from "../../../common/middleware/AuthorizeMiddlewate";
import {
    CompanyPermissions
} from "../../authentication-management-service/authorization/authorize/io/Permissions";
import {
    CompanyManagementController
} from "../controllers/CompanyManagementController";
import { InstantiationError } from "../../../errors/InstantiationError";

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

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: CompanyManagementController;

    /** Creates an instance of `CompanyManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {CompanyManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CompanyManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyManagementRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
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
            CompanyManagementRouter.instance = new CompanyManagementRouter(CompanyManagementControllerImpl.getInstance(), Enforce);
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
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(authorize(CompanyPermissions.READ_COMPANY, CompanyPermissions.READ_COMPANY_STRICT), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(CompanyPermissions.CREATE_COMPANY), this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(authorize(CompanyPermissions.READ_COMPANY, CompanyPermissions.READ_COMPANY_STRICT), this.controller.fetchByIdHandler)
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
