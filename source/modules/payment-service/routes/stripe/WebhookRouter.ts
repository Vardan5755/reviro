import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    WebhookControllerImpl
} from "@modules/payment-service/controllers/stripe/impl/WebhookControllerImpl";
import {
    WebhookController
} from "@modules/payment-service/controllers/stripe/WebhookController";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import express from "express";

/**
 * Class representing the router for payment-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class WebhookRouter extends CustomRouter
{
    /**
     * The singleton instance of `WebhookRouter`.
     * */
    private static instance: WebhookRouter;

    /**
     * The controller instance for handling payment-related requests.
     */
    private readonly controller: WebhookController;

    /** Creates an instance of `WebhookRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {WebhookController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: WebhookController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use WebhookRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of WebhookRouter.
     *
     * @returns The singleton instance of WebhookRouter.
     */
    public static getInstance(): WebhookRouter
    {
        if (!WebhookRouter.instance)
        {
            WebhookRouter.instance = new WebhookRouter(WebhookControllerImpl.getInstance(), Enforce);
        }

        return WebhookRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        // TODO review later to add middleware for raw.body;
        this.route("/")
            .all(supportedHttpMethods(HttpMethods.POST))
            .post(express.raw({ type: "application/json" }), this.controller.handleWebhook);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
