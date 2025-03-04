import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewerControllerImpl
} from "@modules/user-service/controllers/reviewer/impl/ReviewerControllerImpl";
import {
    ReviewerController
} from "@modules/user-service/controllers/reviewer/ReviewerController";
import {
    ReviewerMiddlewares
} from "@modules/user-service/routes/reviewer/io/ReviewerMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for reviewer-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ReviewerRouter extends CustomRouter
{
    /**
     * The singleton instance of `ReviewerRouter`.
     */
    private static instance: ReviewerRouter;

    /**
     * The controller instance for handling reviewer-related requests.
     */
    private readonly controller: ReviewerController;

    /**
     * Creates an instance of `ReviewerRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {ReviewerController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: ReviewerController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewerRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ReviewerRouter.
     *
     * @returns The singleton instance of ReviewerRouter.
     */
    public static getInstance(): ReviewerRouter
    {
        if (!ReviewerRouter.instance)
        {
            ReviewerRouter.instance = new ReviewerRouter(ReviewerControllerImpl.getInstance(), Enforce);
        }

        return ReviewerRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...ReviewerMiddlewares.common.fetchAllMiddlewares)
            .get(...ReviewerMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...ReviewerMiddlewares.common.createMiddlewares)
            .post(...ReviewerMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/:id")
            .all(...ReviewerMiddlewares.common.idRouteMiddlewares)
            .get(...ReviewerMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...ReviewerMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...ReviewerMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
