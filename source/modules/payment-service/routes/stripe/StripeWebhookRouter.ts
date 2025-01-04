import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { InstantiationError } from "@errors/InstantiationError";
import {
    StripeWebhookControllerImpl
} from "@modules/payment-service/controllers/stripe/impl/StripeWebhookControllerImpl";
import {
    StripeWebhookController
} from "@modules/payment-service/controllers/stripe/StripeWebhookController";
import { HttpMethods } from "@utils/http/HttpMethods";
import { CustomRouter } from "@utils/router/CustomRouter";
import express from "express";

/**
 * Class representing the router for payment-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class StripeWebhookRouter extends CustomRouter
{
    /**
     * The singleton instance of `StripeWebhookRouter`.
     * */
    private static instance: StripeWebhookRouter;

    /**
     * The controller instance for handling payment-related requests.
     */
    private readonly controller: StripeWebhookController;

    /** Creates an instance of `StripeWebhookRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {StripeWebhookController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: StripeWebhookController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeWebhookRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of StripeWebhookRouter.
     *
     * @returns The singleton instance of StripeWebhookRouter.
     */
    public static getInstance(): StripeWebhookRouter
    {
        if (!StripeWebhookRouter.instance)
        {
            StripeWebhookRouter.instance = new StripeWebhookRouter(StripeWebhookControllerImpl.getInstance(), Enforce);
        }

        return StripeWebhookRouter.instance;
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
