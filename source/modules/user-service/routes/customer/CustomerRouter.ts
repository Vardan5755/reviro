import { InstantiationError } from "@errors/InstantiationError";
import { CustomerController } from "@modules/user-service/controllers/customer/CustomerController";
import { CustomerControllerImpl } from "@modules/user-service/controllers/customer/impl/CustomerControllerImpl";
import { ContractRouter } from "@modules/user-service/routes/contract/ContractRouter";
import { CustomerRouterSelf } from "@modules/user-service/routes/customer/CustomerRouterSelf";
import { CustomerMiddlewares } from "@modules/user-service/routes/customer/io/CustomerMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";
import { CustomerSignupRouter } from "@modules/user-service/routes/customer/CustomerSignupRouter";

/**
 * Class representing the router for customer-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class CustomerRouter extends CustomRouter
{
    /**
     * The singleton instance of `CustomerRouter`.
     * */
    private static instance: CustomerRouter;

    /**
     * The controller instance for handling customer-related requests.
     */
    private readonly controller: CustomerController;

    /**
     * Creates an instance of `CustomerRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {CustomerController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: CustomerController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of CustomerRouter.
     *
     * @returns The singleton instance of CustomerRouter.
     */
    public static getInstance(): CustomerRouter
    {
        if (!CustomerRouter.instance)
        {
            CustomerRouter.instance = new CustomerRouter(CustomerControllerImpl.getInstance(), Enforce);
        }

        return CustomerRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `CustomerRouterSelf` for handling `/self` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/self", CustomerRouterSelf.getInstance());

        /**
         * Use the `CustomerSignupRouter` for handling `/signup` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/signup", CustomerSignupRouter.getInstance());

        /**
         * Use the `ContractRouter` for handling `/contract` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/contract", ContractRouter.getInstance());

        this.route("/")
            .all(...CustomerMiddlewares.common.fetchAllMiddlewares)
            .get(...CustomerMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...CustomerMiddlewares.common.createMiddlewares)
            .post(...CustomerMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/onboard")
            .all(...CustomerMiddlewares.common.onboardMiddlewares)
            .post(...CustomerMiddlewares.create.onboardMiddlewares, this.controller.onboardHandler);

        this.route("/resend-email/:id")
            .all(...CustomerMiddlewares.common.resentEmailMiddlewares)
            .post(...CustomerMiddlewares.create.emailMiddlewares, this.controller.resendOnboardingEmailHandler);

        this.route("/adversus/self-onboarding-url")
            .all(...CustomerMiddlewares.common.buildSelfOnboardingURLMiddlewares)
            .post(...CustomerMiddlewares.create.buildSelfOnboardingURLMiddlewares, this.controller.buildSelfOnboardingURLHandler);

        this.route("/:id")
            .all(...CustomerMiddlewares.common.idRouteMiddlewares)
            .get(...CustomerMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...CustomerMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...CustomerMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
