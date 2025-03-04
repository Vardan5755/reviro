import { InstantiationError } from "@errors/InstantiationError";
import {
    RoleControllerImpl
} from "@modules/auth-service/role-management/controllers/roles/impl/RoleControllerImpl";
import {
    RoleController
} from "@modules/auth-service/role-management/controllers/roles/RoleController";
import {
    RoleMiddlewares
} from "@modules/auth-service/role-management/routes/roles/io/RoleMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for user-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class RoleRouter extends CustomRouter
{
    /**
     * The singleton instance of `RoleRouter`.
     */
    private static instance: RoleRouter;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: RoleController;

    /**
     * Creates an instance of `RoleRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {RoleController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: RoleController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RoleRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of RoleRouter.
     *
     * @returns The singleton instance of RoleRouter.
     */
    public static getInstance(): RoleRouter
    {
        if (!RoleRouter.instance)
        {
            RoleRouter.instance = new RoleRouter(RoleControllerImpl.getInstance(), Enforce);
        }

        return RoleRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...RoleMiddlewares.common.fetchAllMiddlewares)
            .get(...RoleMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...RoleMiddlewares.common.createMiddlewares)
            .post(...RoleMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/:id")
            .all(...RoleMiddlewares.common.idRouteMiddlewares)
            .get(...RoleMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...RoleMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...RoleMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
