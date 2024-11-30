import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    ShippingPermissions
} from "../../../authentication-management-service/authorization/authorize/io/Permissions";
import {
    ShippingManagementControllerImpl
} from "../../controllers/shipping/impl/ShippingManagementControllerImpl";
import {
    ShippingManagementController
} from "../../controllers/shipping/ShippingManagementController";

/**
 * Class representing the router for shipping-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ShippingManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `ShippingManagementRouter`.
     * */
    private static instance: ShippingManagementRouter;

    /**
     * The controller instance for handling shipping-related requests.
     */
    private readonly controller: ShippingManagementController;

    /** Creates an instance of `ShippingManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {ShippingManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: ShippingManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ShippingManagementController.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ShippingManagementRouter.
     *
     * @returns The singleton instance of ShippingManagementRouter.
     */
    public static getInstance(): ShippingManagementRouter
    {
        if (!ShippingManagementRouter.instance)
        {
            ShippingManagementRouter.instance = new ShippingManagementRouter(ShippingManagementControllerImpl.getInstance(), Enforce);
        }

        return ShippingManagementRouter.instance;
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
            .get(authorize(ShippingPermissions.READ_SHIPPING, ShippingPermissions.READ_SHIPPING_STRICT, ShippingPermissions.READ_SHIPPING_SELF), this.controller.fetchAllHandler);

        this.route("/create")
            .all(supportedHttpMethods(HttpMethods.POST), verifyJwtToken())
            .post(authorize(ShippingPermissions.CREATE_SHIPPING), this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), verifyJwtToken())
            .get(authorize(ShippingPermissions.READ_SHIPPING, ShippingPermissions.READ_SHIPPING_STRICT, ShippingPermissions.READ_SHIPPING_SELF), this.controller.fetchByIdHandler)
            .put(authorize(ShippingPermissions.UPDATE_SHIPPING, ShippingPermissions.UPDATE_SHIPPING_SELF), this.controller.updateHandler)
            .delete(authorize(ShippingPermissions.DELETE_SHIPPING), this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
