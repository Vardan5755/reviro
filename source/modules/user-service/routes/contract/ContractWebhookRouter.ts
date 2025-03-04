import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ContractWebhookController
} from "@modules/user-service/controllers/contract/ContractWebhookController";
import {
    ContractWebhookControllerImpl
} from "@modules/user-service/controllers/contract/impl/ContractWebhookControllerImpl";

import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for payment-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ContractWebhookRouter extends CustomRouter
{
    /**
     * The singleton instance of `ContractWebhookRouter`.
     * */
    private static instance: ContractWebhookRouter;

    /**
     * The controller instance for handling payment-related requests.
     */
    private readonly controller: ContractWebhookController;

    /**
     * Creates an instance of `ContractWebhookRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {ContractWebhookController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: ContractWebhookController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ContractWebhookRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ContractWebhookRouter.
     *
     * @returns The singleton instance of ContractWebhookRouter.
     */
    public static getInstance(): ContractWebhookRouter
    {
        if (!ContractWebhookRouter.instance)
        {
            ContractWebhookRouter.instance = new ContractWebhookRouter(ContractWebhookControllerImpl.getInstance(), Enforce);
        }

        return ContractWebhookRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(this.controller.handleWebhook);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
