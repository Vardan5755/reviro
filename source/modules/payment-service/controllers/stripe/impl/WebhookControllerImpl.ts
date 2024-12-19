import { InstantiationError } from "@errors/InstantiationError";
import {
    WebhookController
} from "@modules/payment-service/controllers/stripe/WebhookController";
import {
    WebhookServiceImpl
} from "@modules/payment-service/services/stripe/impl/WebhookServiceImpl";
import {
    WebhookService
} from "@modules/payment-service/services/stripe/WebhookService";
import { createLogger } from "@utils/logger/Log";
import { NextFunction, Request, Response } from "express";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling payment-related operations.
 * This class provides methods to create, delete, retrieve, and assign payments.
 */
export class WebhookControllerImpl implements WebhookController
{
    /**
     * The singleton instance of WebhookController.
     * @private
     */
    private static instance: WebhookController;

    /**
     * The WebhookService instance to use for payment operations.
     * @private
     */
    private service: WebhookService;

    /**
     * Constructs a new WebhookController instance.
     *
     * @param service - The WebhookService instance to use for payment operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: WebhookService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use WebhookController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of WebhookController.
     *
     * @returns The singleton instance of WebhookController.
     */
    public static getInstance(): WebhookController
    {
        if (!WebhookControllerImpl.instance)
        {
            WebhookControllerImpl.instance = new WebhookControllerImpl(WebhookServiceImpl.getInstance(), Enforce);
        }

        return WebhookControllerImpl.instance;
    }

    /**
     * Handles the webhook from the payment service.
     * @param req - The request object.
     * @param _res - The response object.
     * @param next - The next middleware function.
     */
    public handleWebhook: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, _res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            await this.service.handleWebhook({
                body: req.body,
                signature: req.headers["stripe-signature"]
            });
        }
        catch (error)
        {
            logger.error(error.message);
            next(error);

            return;
        }
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
