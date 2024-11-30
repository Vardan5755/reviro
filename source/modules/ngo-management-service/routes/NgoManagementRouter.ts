import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    NgoPermissions
} from "../../authentication-management-service/authorization/authorize/io/Permissions";
import {
    NgoManagementControllerImpl
} from "../controllers/impl/NgoManagementControllerImpl";
import {
    NgoManagementController
} from "../controllers/NgoManagementController";

/**
 * Class representing the router for ngo-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class NgoManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `NgoManagementRouter`.
     * */
    private static instance: NgoManagementRouter;

    /**
     * The controller instance for handling ngo-related requests.
     */
    private readonly controller: NgoManagementController;

    /** Creates an instance of `NgoManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {NgoManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: NgoManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use NgoManagementRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of NgoManagementRouter.
     *
     * @returns The singleton instance of NgoManagementRouter.
     */
    public static getInstance(): NgoManagementRouter
    {
        if (!NgoManagementRouter.instance)
        {
            NgoManagementRouter.instance = new NgoManagementRouter(NgoManagementControllerImpl.getInstance(), Enforce);
        }

        return NgoManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(NgoPermissions.READ_NGO, NgoPermissions.READ_NGO_STRICT, NgoPermissions.READ_NGO_SELF), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(NgoPermissions.CREATE_NGO), this.controller.createHandler);

        this.route("/company/:id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(NgoPermissions.READ_NGO, NgoPermissions.READ_NGO_STRICT, NgoPermissions.READ_NGO_SELF), this.controller.fetchByCompanyIdHandler);

        this.route("/location/:id")
            .all(supportedHttpMethods(HttpMethods.GET), verifyJwtToken())
            .get(authorize(NgoPermissions.READ_NGO, NgoPermissions.READ_NGO_STRICT, NgoPermissions.READ_NGO_SELF), this.controller.fetchByLocationIdHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), verifyJwtToken())
            .get(authorize(NgoPermissions.READ_NGO, NgoPermissions.READ_NGO_STRICT, NgoPermissions.READ_NGO_SELF), this.controller.fetchByIdHandler)
            .put(authorize(NgoPermissions.UPDATE_NGO, NgoPermissions.UPDATE_NGO_SELF), this.controller.updateHandler)
            .delete(authorize(NgoPermissions.DELETE_NGO), this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
