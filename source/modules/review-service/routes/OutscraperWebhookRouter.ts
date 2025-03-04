import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";

import {
    OutscraperWebhookControllerImpl
} from "@modules/review-service/controllers/impl/OutscraperWebhookControllerImpl";
import {
    OutscraperWebhookController
} from "@modules/review-service/controllers/OutscraperWebhookController";

import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for payment-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class OutscraperWebhookRouter extends CustomRouter
{
    /**
     * The singleton instance of `OutscraperWebhookRouter`.
     * */
    private static instance: OutscraperWebhookRouter;

    /**
     * The controller instance for handling payment-related requests.
     */
    private readonly controller: OutscraperWebhookController;

    /**
     * Creates an instance of `OutscraperWebhookRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {OutscraperWebhookController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: OutscraperWebhookController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use OutscraperWebhookRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of OutscraperWebhookRouter.
     *
     * @returns The singleton instance of OutscraperWebhookRouter.
     */
    public static getInstance(): OutscraperWebhookRouter
    {
        if (!OutscraperWebhookRouter.instance)
        {
            OutscraperWebhookRouter.instance = new OutscraperWebhookRouter(OutscraperWebhookControllerImpl.getInstance(), Enforce);
        }

        return OutscraperWebhookRouter.instance;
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
