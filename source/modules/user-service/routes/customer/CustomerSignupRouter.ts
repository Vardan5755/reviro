import { InstantiationError } from "@errors/InstantiationError";
import { CustomerSignupController } from "@modules/user-service/controllers/customer/CustomerSignupController";
import {
    CustomerSignupControllerImpl
} from "@modules/user-service/controllers/customer/impl/CustomerSignupControllerImpl";
import { CustomRouter } from "@utils/router/CustomRouter";
import { CustomerSignupMiddlewares } from "@modules/user-service/routes/customer/io/CustomerSignupMiddlewares";

/**
 * Class representing the router for customer signup related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CustomerSignupRouter extends CustomRouter
{
    /**
     * The singleton instance of `CustomerSignupRouter`.
     * */
    private static instance: CustomerSignupRouter;

    /**
     * The controller instance for handling customer-related requests.
     */
    private readonly controller: CustomerSignupController;

    /**
     * Creates an instance of `CustomerSignupRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {CustomerSignupController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CustomerSignupController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerSignupRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CustomerSignupRouter.
     *
     * @returns The singleton instance of CustomerSignupRouter.
     */
    public static getInstance(): CustomerSignupRouter
    {
        if (!CustomerSignupRouter.instance)
        {
            CustomerSignupRouter.instance = new CustomerSignupRouter(CustomerSignupControllerImpl.getInstance(), Enforce);
        }

        return CustomerSignupRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...CustomerSignupMiddlewares.common.signupMiddlewares)
            .post(...CustomerSignupMiddlewares.create.signupMiddlewares, this.controller.signupHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
