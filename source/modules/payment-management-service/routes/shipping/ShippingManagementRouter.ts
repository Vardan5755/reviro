import { authorize } from "@common/middleware/AuthorizeMiddlewate";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    ShippingPermissions
} from "../../../authentication-management-service/authorization/authorize/io/Permissions";
import {
    JWT
} from "../../../authentication-management-service/authorization/verify/jwt/JWT";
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
export class ShippingManagementService extends CustomRouter
{
    /**
     * The singleton instance of `ShippingManagementService`.
     * */
    private static instance: ShippingManagementService;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: ShippingManagementController;

    /** Creates an instance of `ShippingManagementService`.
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
     * Returns the singleton instance of ShippingManagementService.
     *
     * @returns The singleton instance of ShippingManagementService.
     */
    public static getInstance(): ShippingManagementService
    {
        if (!ShippingManagementService.instance)
        {
            ShippingManagementService.instance = new ShippingManagementService(ShippingManagementControllerImpl.getInstance(), Enforce);
        }

        return ShippingManagementService.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(ShippingPermissions.CREATE_SHIPPING), this.controller.createHandler);

        this.route("/:id")
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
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
