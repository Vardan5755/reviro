import { authorize } from "@common/middleware/AuthorizeMiddlewate";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewerPermissions
} from "@modules/authentication-management-service/authorization/authorize/io/Permissions";
import {
    ReviewerManagementControllerImpl
} from "@modules/user-management-service/controllers/reviewer/impl/ReviewerManagementControllerImpl";
import {
    ReviewerManagementController
} from "@modules/user-management-service/controllers/reviewer/ReviewerManagementController";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

import {
    JWT
} from "source/modules/authentication-management-service/authorization/verify/jwt/JWT";

/**
 * Class representing the router for reviewer-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ReviewerManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `ReviewerManagementRouter`.
     */
    private static instance: ReviewerManagementRouter;

    /**
     * The controller instance for handling reviewer-related requests.
     */
    private readonly controller: ReviewerManagementController;

    /** Creates an instance of `ReviewerManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {ReviewerManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: ReviewerManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ReviewerManagementRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ReviewerManagementRouter.
     *
     * @returns The singleton instance of ReviewerManagementRouter.
     */
    public static getInstance(): ReviewerManagementRouter
    {
        if (!ReviewerManagementRouter.instance)
        {
            ReviewerManagementRouter.instance = new ReviewerManagementRouter(ReviewerManagementControllerImpl.getInstance(), Enforce);
        }

        return ReviewerManagementRouter.instance;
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
            .get(authorize(ReviewerPermissions.READ_REVIEWER, ReviewerPermissions.READ_REVIEWER_STRICT), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(ReviewerPermissions.CREATE_REVIEWER), this.controller.createHandler);

        this.route("/profile")
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .post(authorize(ReviewerPermissions.READ_REVIEWER, ReviewerPermissions.READ_REVIEWER_STRICT, ReviewerPermissions.READ_REVIEWER_SELF), this.controller.fetchProfileHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(authorize(ReviewerPermissions.READ_REVIEWER, ReviewerPermissions.READ_REVIEWER_STRICT, ReviewerPermissions.READ_REVIEWER_SELF), this.controller.fetchByIdHandler)
            .put(authorize(ReviewerPermissions.UPDATE_REVIEWER, ReviewerPermissions.UPDATE_REVIEWER_SELF), this.controller.updateHandler)
            .delete(authorize(ReviewerPermissions.DELETE_REVIEWER), this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
