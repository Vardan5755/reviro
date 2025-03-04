import { InstantiationError } from "@errors/InstantiationError";
import {
    GroupControllerImpl
} from "@modules/auth-service/role-management/controllers/groups/impl/GroupControllerImpl";
import {
    GroupController
} from "@modules/auth-service/role-management/controllers/groups/GroupController";
import { CustomRouter } from "@utils/router/CustomRouter";
import { GroupMiddlewares } from "@modules/auth-service/role-management/routes/groups/io/GroupMiddlewares";

/**
 * Class representing the router for group-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class GroupRouter extends CustomRouter
{
    /**
     * The singleton instance of `GroupRouter`.
     */
    private static instance: GroupRouter;

    /**
     * The controller instance for handling group-related requests.
     */
    private readonly controller: GroupController;

    /**
     * Creates an instance of `GroupRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {GroupController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: GroupController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use GroupRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of GroupRouter.
     *
     * @returns The singleton instance of GroupRouter.
     */
    public static getInstance(): GroupRouter
    {
        if (!GroupRouter.instance)
        {
            GroupRouter.instance = new GroupRouter(GroupControllerImpl.getInstance(), Enforce);
        }

        return GroupRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...GroupMiddlewares.common.fetchAllMiddlewares)
            .get(...GroupMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...GroupMiddlewares.common.createMiddlewares)
            .post(...GroupMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/:id")
            .all(...GroupMiddlewares.common.idRouteMiddlewares)
            .get(...GroupMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...GroupMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...GroupMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
