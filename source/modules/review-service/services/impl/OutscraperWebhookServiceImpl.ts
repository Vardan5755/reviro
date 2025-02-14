import { RabbitManager } from "@config/rabbit/RabbitManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {
    OutscraperWebhookService
} from "@modules/review-service/services/OutscraperWebhookService";
import {
    OutscraperWebhookDataValidator
} from "@modules/review-service/services/validator/OutscraperWebhookDataValidator";
import { createLogger } from "@utils/logger/Log";
import { ValidationResult } from "joi";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

export class OutscraperWebhookServiceImpl implements OutscraperWebhookService
{
    /**
     * Singleton instance of OutscraperWebhookService.
     * @private
     */
    private static instance: OutscraperWebhookService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use OutscraperWebhookService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of OutscraperWebhookService.
     *
     * @returns The singleton instance of OutscraperWebhookService.
     */
    public static getInstance(): OutscraperWebhookService
    {
        if (!OutscraperWebhookServiceImpl.instance)
        {
            OutscraperWebhookServiceImpl.instance = new OutscraperWebhookServiceImpl(Enforce);
        }

        return OutscraperWebhookServiceImpl.instance;
    }

    /**
     * Webhook handler for Outscraper.
     *
     * @param data - The request body containing webhook data.
     * @returns The void.
     * @throws ValidationError if validation fails.
     * @throws ServerError if webhook fails.
     */
    public async handleWebhook(data: {}): Promise<void>
    {
        logger.info(data, "Processing webhook data.");
        const validation: ValidationResult = OutscraperWebhookDataValidator.validateWebhookResponse(data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        try
        {
            await RabbitManager.getInstance().publishToQueue({
                action: Actions.PROCESS_REVIEWS_WEBHOOK,
                ...validation.value
            });
            logger.info("Webhook data processed successfully.");
        }
        catch (error)
        {
            logger.error(`Failed to process webhook data: ${error.message}`);
            throw new ServerError(ServerError.INTERNAL, error.message);
        }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
