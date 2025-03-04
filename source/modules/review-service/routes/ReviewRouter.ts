import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewControllerImpl
} from "@modules/review-service/controllers/impl/ReviewControllerImpl";
import {
    ReviewController
} from "@modules/review-service/controllers/ReviewController";
import {
    ReviewMiddlewares
} from "@modules/review-service/routes/io/ReviewMiddlewares";
import {
    OutscraperWebhookRouter
} from "@modules/review-service/routes/OutscraperWebhookRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for review-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ReviewRouter extends CustomRouter
{
    /**
     * The singleton instance of `ReviewRouter`.
     * */
    private static instance: ReviewRouter;

    /**
     * The controller instance for handling review-related requests.
     */
    private readonly controller: ReviewController;

    /**
     * Creates an instance of `ReviewRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {ReviewController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: ReviewController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewController.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ReviewRouter.
     *
     * @returns The singleton instance of ReviewRouter.
     */
    public static getInstance(): ReviewRouter
    {
        if (!ReviewRouter.instance)
        {
            ReviewRouter.instance = new ReviewRouter(ReviewControllerImpl.getInstance(), Enforce);
        }

        return ReviewRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `OutscraperWebhookRouter` for handling `/webhook` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/webhook", OutscraperWebhookRouter.getInstance());

        this.route("/")
            .all(...ReviewMiddlewares.common.fetchAllMiddlewares)
            .get(...ReviewMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...ReviewMiddlewares.common.createMiddlewares)
            .post(...ReviewMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/heroboard/:heroboard_id")
            .all(...ReviewMiddlewares.common.fetchByHeroboardIdMiddlewares)
            .get(...ReviewMiddlewares.fetch.fetchByHeroboardIdMiddlewares, this.controller.fetchByHeroboardIdHandler);

        this.route("/places/sync")
            .all(...ReviewMiddlewares.common.initiateFetchReviewsMiddlewares)
            .post(...ReviewMiddlewares.sync.initiateFetchReviewsMiddlewares, this.controller.initiateFetchReviewsHandler);

        this.route("/:id")
            .all(...ReviewMiddlewares.common.idRouteMiddlewares)
            .get(...ReviewMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...ReviewMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...ReviewMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
