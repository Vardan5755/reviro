import { InstantiationError } from "@errors/InstantiationError";
import {
    ContractController
} from "@modules/user-service/controllers/contract/ContractController";
import {
    ContractControllerImpl
} from "@modules/user-service/controllers/contract/impl/ContractControllerImpl";
import {
    ContractWebhookRouter
} from "@modules/user-service/routes/contract/ContractWebhookRouter";
import {
    ContractMiddlewares
} from "@modules/user-service/routes/contract/io/ContractMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for contract-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ContractRouter extends CustomRouter
{
    /**
     * The singleton instance of `ContractRouter`.
     * */
    private static instance: ContractRouter;

    /**
     * The controller instance for handling contract-related requests.
     */
    private readonly controller: ContractController;

    /**
     * Creates an instance of `ContractRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {ContractController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: ContractController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ContractRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ContractRouter.
     *
     * @returns The singleton instance of ContractRouter.
     */
    public static getInstance(): ContractRouter
    {
        if (!ContractRouter.instance)
        {
            ContractRouter.instance = new ContractRouter(ContractControllerImpl.getInstance(), Enforce);
        }

        return ContractRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `ContractWebhookRouter` for handling `/contract` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/webhook", ContractWebhookRouter.getInstance());

        this.route("/")
            .all(...ContractMiddlewares.common.fetchAllMiddlewares)
            .get(this.controller.fetchAllHandler);

        this.route("/create")
            .all(...ContractMiddlewares.common.createMiddlewares)
            .post(...ContractMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/:email")
            .all(...ContractMiddlewares.common.emailRouteMiddlewares)
            .post(...ContractMiddlewares.fetch.fetchByEmailMiddlewares, this.controller.fetchByEmailHandler);

        this.route("/single/:id")
            .all(...ContractMiddlewares.common.idRouteMiddlewares)
            .get(...ContractMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
