import { InstantiationError } from "@errors/InstantiationError";
import {
    PermissionControllerImpl
} from "@modules/auth-service/role-management/controllers/permissions/impl/PermissionControllerImpl";
import {
    PermissionController
} from "@modules/auth-service/role-management/controllers/permissions/PermissionController";
import {
    PermissionMiddlewares
} from "@modules/auth-service/role-management/routes/permission/io/PermissionMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for permission-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class PermissionRouter extends CustomRouter
{
    /**
     * The singleton instance of `PermissionRouter`.
     */
    private static instance: PermissionRouter;

    /**
     * The controller instance for handling permission-related requests.
     */
    private readonly controller: PermissionController;

    /**
     * Creates an instance of `PermissionRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {PermissionController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: PermissionController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PermissionRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of PermissionRouter.
     *
     * @returns The singleton instance of PermissionRouter.
     */
    public static getInstance(): PermissionRouter
    {
        if (!PermissionRouter.instance)
        {
            PermissionRouter.instance = new PermissionRouter(PermissionControllerImpl.getInstance(), Enforce);
        }

        return PermissionRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...PermissionMiddlewares.common.fetchAllMiddlewares)
            .get(...PermissionMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...PermissionMiddlewares.common.createMiddlewares)
            .post(...PermissionMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/:id")
            .all(...PermissionMiddlewares.common.idRouteMiddlewares)
            .get(...PermissionMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...PermissionMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...PermissionMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
