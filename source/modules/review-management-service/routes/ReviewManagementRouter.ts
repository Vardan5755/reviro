import { CustomRouter } from "../../../utils/router/CustomRouter";
import {
    ReviewManagementControllerImpl
} from "../controllers/impl/ReviewManagementControllerImpl";
import {
    supportedHttpMethods
} from "../../../common/middleware/CommonMiddleware";
import { HttpMethods } from "../../../utils/http/HttpMethods";
import {
    JWT
} from "../../authentication-management-service/authorization/verify/jwt/JWT";
import { authorize } from "../../../common/middleware/AuthorizeMiddlewate";
import {
    ReviewPermissions
} from "../../authentication-management-service/authorization/authorize/io/Permissions";
import {
    ReviewManagementController
} from "../controllers/ReviewManagementController";
import { InstantiationError } from "../../../errors/InstantiationError";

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewManagementController.getInstance() instead of new.");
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
            ReviewManagementRouter.instance = new ReviewManagementRouter(ReviewManagementControllerImpl.getInstance(), Enforce);
        }

        return ReviewManagementRouter.instance;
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
            .get(authorize(ReviewPermissions.READ_REVIEW, ReviewPermissions.READ_REVIEW_STRICT), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(ReviewPermissions.CREATE_REVIEW), this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(authorize(ReviewPermissions.READ_REVIEW, ReviewPermissions.READ_REVIEW_STRICT), this.controller.fetchByIdHandler)
            .put(authorize(ReviewPermissions.UPDATE_REVIEW, ReviewPermissions.UPDATE_REVIEW_SELF), this.controller.updateHandler)
            .delete(authorize(ReviewPermissions.DELETE_REVIEW), this.controller.deleteHandler);

        this.route("/places/sync")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(ReviewPermissions.SYNC_REVIEWS), this.controller.syncPlaceDetailsHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
