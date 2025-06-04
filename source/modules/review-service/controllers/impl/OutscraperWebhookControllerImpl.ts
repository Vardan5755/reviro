import { InstantiationError } from "@errors/InstantiationError";

import { OutscraperWebhookController } from "@modules/review-service/controllers/OutscraperWebhookController";
import { OutscraperWebhookServiceImpl } from "@modules/review-service/services/impl/OutscraperWebhookServiceImpl";
import { OutscraperWebhookService } from "@modules/review-service/services/OutscraperWebhookService";

import { createLogger } from "@utils/logger/Log";
import { NextFunction, Request, Response } from "express";
import pino from "pino";
import { constants as HttpStatuses } from "http2";
import { ServiceResponse } from "@utils/response/ServiceResponse";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling scraping-related operations.
 * This class provides methods to create, delete, retrieve, and assign payments.
 */
export class OutscraperWebhookControllerImpl implements OutscraperWebhookController
{
    /**
     * The singleton instance of OutscraperWebhookControllerImpl.
     * @private
     */
    private static instance: OutscraperWebhookController;

    /**
     * The OutscraperWebhookService instance to use for payment operations.
     * @private
     */
    private service: OutscraperWebhookService;

    /**
     * Constructs a new OutscraperWebhookControllerImpl instance.
     *
     * @param service - The OutscraperWebhookService instance to use for payment operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: OutscraperWebhookService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use OutscraperWebhookControllerImpl.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of OutscraperWebhookControllerImpl.
     *
     * @returns The singleton instance of OutscraperWebhookControllerImpl.
     */
    public static getInstance(): OutscraperWebhookController
    {
        if (!OutscraperWebhookControllerImpl.instance)
        {
            OutscraperWebhookControllerImpl.instance = new OutscraperWebhookControllerImpl(OutscraperWebhookServiceImpl.getInstance(), Enforce);
        }

        return OutscraperWebhookControllerImpl.instance;
    }

    /**
     * Handles the webhook from the payment service.
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public handleWebhook: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            await this.service.handleWebhook(req.body);
        }
        catch (error)
        {
            logger.error(error.message);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, {});
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
