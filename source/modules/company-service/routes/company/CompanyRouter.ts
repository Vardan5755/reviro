import { InstantiationError } from "@errors/InstantiationError";
import {
    CompanyController
} from "@modules/company-service/controllers/company/CompanyController";
import {
    CompanyControllerImpl
} from "@modules/company-service/controllers/company/impl/CompanyControllerImpl";
import {
    CompanyMiddlewares
} from "@modules/company-service/routes/company/io/CompanyMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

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
    private readonly controller: CompanyController;

    /**
     * Creates an instance of `CompanyRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {CompanyController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CompanyController, enforce: () => void)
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
            CompanyRouter.instance = new CompanyRouter(CompanyControllerImpl.getInstance(), Enforce);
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
            .all(...CompanyMiddlewares.common.fetchAllMiddlewares)
            .get(...CompanyMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...CompanyMiddlewares.common.createMiddlewares)
            .post(...CompanyMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/customers/:id/reviews/oldest")
            .all(...CompanyMiddlewares.common.idRouteMiddlewares)
            .get(...CompanyMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchOldestReviewDateByCustomerIdHandler);

        this.route("/:id")
            .all(...CompanyMiddlewares.common.idRouteMiddlewares)
            .get(...CompanyMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...CompanyMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...CompanyMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
