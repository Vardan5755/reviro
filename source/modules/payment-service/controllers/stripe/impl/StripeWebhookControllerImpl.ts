import { InstantiationError } from "@errors/InstantiationError";
import {
    StripeWebhookController
} from "@modules/payment-service/controllers/stripe/StripeWebhookController";
import {
    StripeWebhookServiceImpl
} from "@modules/payment-service/services/stripe/impl/StripeWebhookServiceImpl";
import {
    StripeWebhookService
} from "@modules/payment-service/services/stripe/StripeWebhookService";
import { createLogger } from "@utils/logger/Log";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling payment-related operations.
 * This class provides methods to create, delete, retrieve, and assign payments.
 */
export class StripeWebhookControllerImpl implements StripeWebhookController
{
    /**
     * The singleton instance of StripeWebhookControllerImpl.
     * @private
     */
    private static instance: StripeWebhookController;

    /**
     * The StripeWebhookService instance to use for payment operations.
     * @private
     */
    private service: StripeWebhookService;

    /**
     * Constructs a new StripeWebhookControllerImpl instance.
     *
     * @param service - The StripeWebhookService instance to use for payment operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: StripeWebhookService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeWebhookControllerImpl.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of StripeWebhookControllerImpl.
     *
     * @returns The singleton instance of StripeWebhookControllerImpl.
     */
    public static getInstance(): StripeWebhookController
    {
        if (!StripeWebhookControllerImpl.instance)
        {
            StripeWebhookControllerImpl.instance = new StripeWebhookControllerImpl(StripeWebhookServiceImpl.getInstance(), Enforce);
        }

        return StripeWebhookControllerImpl.instance;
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
            console.log("Req ", req);
            console.log("Headers ", req.headers);
            console.log("Req headers ", req.headers["stripe-account"])
            console.log("Req Quert ", req.query.stripe_account)
            await this.service.handleWebhook({
                body: req["rawBody"],
                signature: req.headers["stripe-signature"],
                stripe_account: req.query.stripe_account
            });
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
