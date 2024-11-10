import { authorize } from '@common/middleware/AuthorizeMiddlewate';
import { supportedHttpMethods } from '@common/middleware/CommonMiddleware';
import { InstantiationError } from '@errors/InstantiationError';
import {
    CustomerManagementController
} from '@modules/user-management-service/controllers/customer/CustomerManagementController';
import {
    CustomerManagementControllerImpl
} from '@modules/user-management-service/controllers/customer/impl/CustomerManagementControllerImpl';
import { HttpMethods } from '@utils/http/HttpMethods';
import { CustomRouter } from '@utils/router/CustomRouter';
import {
    CustomerPermissions
} from 'source/modules/authentication-management-service/authorization/authorize/io/Permissions';
import {
    JWT
} from 'source/modules/authentication-management-service/authorization/verify/jwt/JWT';

/**
 * Class representing the router for customer-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CustomerManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `CustomerManagementRouter`.
     * */
    private static instance: CustomerManagementRouter;

    /**
     * The controller instance for handling user-related requests.
     */
    private readonly controller: CustomerManagementController;

    /** Creates an instance of `CustomerManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {CustomerManagementController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CustomerManagementController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, 'Error: Instantiation failed: Use CustomerManagementRouter.getInstance() instead of new.');
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CustomerManagementRouter.
     *
     * @returns The singleton instance of CustomerManagementRouter.
     */
    public static getInstance(): CustomerManagementRouter
    {
        if (!CustomerManagementRouter.instance)
        {
            CustomerManagementRouter.instance = new CustomerManagementRouter(CustomerManagementControllerImpl.getInstance(), Enforce);
        }

        return CustomerManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route('/')
            .all(supportedHttpMethods(HttpMethods.GET), JWT.authenticateJWT)
            .get(authorize(CustomerPermissions.READ_CUSTOMER, CustomerPermissions.READ_CUSTOMER_STRICT), this.controller.fetchAllHandler);

        this.route('/create')
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(CustomerPermissions.CREATE_CUSTOMER), this.controller.createHandler);

        this.route('/onboard')
            .all(supportedHttpMethods(HttpMethods.POST), JWT.authenticateJWT)
            .post(authorize(CustomerPermissions.ONBOARD_CUSTOMER), this.controller.onboardHandler);

        this.route('/:id')
            .all(supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT), JWT.authenticateJWT)
            .get(authorize(CustomerPermissions.READ_CUSTOMER, CustomerPermissions.READ_CUSTOMER_STRICT, CustomerPermissions.READ_CUSTOMER_SELF), this.controller.fetchByIdHandler)
            .put(authorize(CustomerPermissions.UPDATE_CUSTOMER, CustomerPermissions.UPDATE_CUSTOMER_SELF), this.controller.updateHandler)
            .delete(authorize(CustomerPermissions.DELETE_CUSTOMER), this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
