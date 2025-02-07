import { InstantiationError } from "@errors/InstantiationError";
import {
    ContractWebhookController
} from "@modules/user-service/controllers/contract/ContractWebhookController";
import {
    ContractWebhookService
} from "@modules/user-service/services/contract/ContractWebhookService";
import {
    ContractWebhookServiceImpl
} from "@modules/user-service/services/contract/impl/ContractWebhookServiceImpl";

import { createLogger } from "@utils/logger/Log";
import { NextFunction, Request, Response } from "express";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling scraping-related operations.
 * This class provides methods to create, delete, retrieve, and assign payments.
 */
export class ContractWebhookControllerImpl implements ContractWebhookController
{
    /**
     * The singleton instance of ContractWebhookControllerImpl.
     * @private
     */
    private static instance: ContractWebhookController;

    /**
     * The ContractWebhookService instance to use for payment operations.
     * @private
     */
    private service: ContractWebhookService;

    /**
     * Constructs a new ContractWebhookControllerImpl instance.
     *
     * @param service - The ContractWebhookService instance to use for payment operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: ContractWebhookService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ContractWebhookControllerImpl.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of ContractWebhookControllerImpl.
     *
     * @returns The singleton instance of ContractWebhookControllerImpl.
     */
    public static getInstance(): ContractWebhookController
    {
        if (!ContractWebhookControllerImpl.instance)
        {
            ContractWebhookControllerImpl.instance = new ContractWebhookControllerImpl(ContractWebhookServiceImpl.getInstance(), Enforce);
        }

        return ContractWebhookControllerImpl.instance;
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
            await this.service.handleWebhook(req.body);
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
