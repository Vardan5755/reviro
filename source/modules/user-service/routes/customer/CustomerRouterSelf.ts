import { InstantiationError } from "@errors/InstantiationError";
import {
    CustomerController
} from "@modules/user-service/controllers/customer/CustomerController";
import {
    CustomerControllerImpl
} from "@modules/user-service/controllers/customer/impl/CustomerControllerImpl";
import {
    CustomerSelfMiddlewares
} from "@modules/user-service/routes/customer/io/CustomerSelfMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for self-customer-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CustomerRouterSelf extends CustomRouter
{
    /**
     * The singleton instance of `CustomerRouterSelf`.
     * */
    private static instance: CustomerRouterSelf;

    /**
     * The controller instance for handling customer-related requests.
     */
    private readonly controller: CustomerController;

    /**
     * Creates an instance of `CustomerRouterSelf`.
     * Initializes the router with the provided controller.
     *
     * @param {CustomerController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CustomerController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerRouterSelf.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CustomerRouterSelf.
     *
     * @returns The singleton instance of CustomerRouterSelf.
     */
    public static getInstance(): CustomerRouterSelf
    {
        if (!CustomerRouterSelf.instance)
        {
            CustomerRouterSelf.instance = new CustomerRouterSelf(CustomerControllerImpl.getInstance(), Enforce);
        }

        return CustomerRouterSelf.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/onboard")
            .all(...CustomerSelfMiddlewares.common.onboardMiddlewares)
            .post(...CustomerSelfMiddlewares.create.onboardMiddlewares, this.controller.selfOnboardHandler);

        this.route("/:email")
            .all(...CustomerSelfMiddlewares.common.idRouteMiddlewares)
            .get(...CustomerSelfMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchCurrentStateByIdHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
