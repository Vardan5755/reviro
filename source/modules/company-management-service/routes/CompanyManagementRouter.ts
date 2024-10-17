import { CustomRouter } from "../../../utils/router/CustomRouter";
import { CompanyManagementController } from "../controllers/CompanyManagementController";
import { supportedHttpMethods } from "../../../middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import { JWT } from "../../../utils/jwt/JWT";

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
            throw new Error("Error: Instantiation failed: Use CompanyManagementRouter.getInstance() instead of new.");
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
            CompanyManagementRouter.instance = new CompanyManagementRouter(CompanyManagementController.getInstance(), Enforce);
        }

        return CompanyManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(this.controller.getCompanyHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(this.controller.createCompanyHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(this.controller.getCompanyByIdHandler)
            .put(this.controller.updateCompanyHandler)
            .delete(this.controller.deleteCompanyHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
