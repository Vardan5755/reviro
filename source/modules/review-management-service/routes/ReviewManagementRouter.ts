import { CustomRouter } from "../../../utils/router/CustomRouter";
import { ReviewManagementController } from "../controllers/ReviewManagementController";
import { supportedHttpMethods } from "../../../middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import { JWT } from "../../../utils/jwt/JWT";

/**
 * Class representing the router for review-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ReviewManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `ReviewManagementRouter`.
     * */
    private static instance: ReviewManagementRouter;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: ReviewManagementController;

    /** Creates an instance of `ReviewManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {ReviewManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: ReviewManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use ReviewManagementController.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ReviewManagementRouter.
     *
     * @returns The singleton instance of ReviewManagementRouter.
     */
    public static getInstance(): ReviewManagementRouter
    {
        if (!ReviewManagementRouter.instance)
        {
            ReviewManagementRouter.instance = new ReviewManagementRouter(ReviewManagementController.getInstance(), Enforce);
        }

        return ReviewManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(this.controller.getReviewHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(this.controller.createReviewHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(this.controller.getReviewByIdHandler)
            .put(this.controller.updateReviewHandler)
            .delete(this.controller.deleteReviewHandler);

        this.route("/places/sync")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(this.controller.syncPlaceDetailsHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
