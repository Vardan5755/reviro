import { InstantiationError } from "@errors/InstantiationError";
import { UserControllerImpl } from "@modules/user-service/controllers/user/impl/UserControllerImpl";
import { UserController } from "@modules/user-service/controllers/user/UserController";
import { UserMiddlewares } from "@modules/user-service/routes/user/io/UserMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for user-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class UserRouter extends CustomRouter
{
    /**
     * The singleton instance of `UserRouter`.
     */
    private static instance: UserRouter;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: UserController;

    /**
     * Creates an instance of `UserRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {UserController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: UserController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UserRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of UserRouter.
     *
     * @returns The singleton instance of UserRouter.
     */
    public static getInstance(): UserRouter
    {
        if (!UserRouter.instance)
        {
            UserRouter.instance = new UserRouter(UserControllerImpl.getInstance(), Enforce);
        }

        return UserRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...UserMiddlewares.common.fetchAllMiddlewares)
            .get(...UserMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...UserMiddlewares.common.createMiddlewares)
            .post(...UserMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/resend-email/:id")
            .all(...UserMiddlewares.common.createMiddlewares)
            .post(...UserMiddlewares.create.emailMiddlewares, this.controller.resendOnboardingEmailHandler);

        this.route("/:id")
            .all(...UserMiddlewares.common.idRouteMiddlewares)
            .get(...UserMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...UserMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...UserMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
