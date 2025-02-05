import { HttpError } from "@errors/HttpError";
import { InstantiationError } from "@errors/InstantiationError";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import {
    StripeControllerSelf
} from "@modules/payment-service/controllers/stripe/StripeControllerSelf";
import {
    StripeServiceSelfImpl
} from "@modules/payment-service/services/stripe/impl/StripeServiceSelfImpl";
import {
    IStripeEntity
} from "@modules/payment-service/services/stripe/io/IStripe";
import {
    StripeServiceSelf
} from "@modules/payment-service/services/stripe/StripeServiceSelf";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import dotenv from "dotenv";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

dotenv.config();

/**
 * Controller class for handling payment-related operations.
 * This class provides methods to create, delete, retrieve, and assign payments.
 */
export class StripeControllerSelfImpl implements StripeControllerSelf
{
    /**
     * The singleton instance of StripeControllerSelf.
     * @private
     */
    private static instance: StripeControllerSelf;

    /**
     * The StripeServiceSelf instance to use for payment operations.
     * @private
     */
    private service: StripeServiceSelf;

    /**
     * Constructs a new StripeControllerSelf instance.
     *
     * @param service - The StripeServiceSelf instance to use for payment operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: StripeServiceSelf, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeControllerSelf.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of StripeControllerSelf.
     *
     * @returns The singleton instance of StripeControllerSelf.
     */
    public static getInstance(): StripeControllerSelf
    {
        if (!StripeControllerSelfImpl.instance)
        {
            StripeControllerSelfImpl.instance = new StripeControllerSelfImpl(StripeServiceSelfImpl.getInstance(), Enforce);
        }

        return StripeControllerSelfImpl.instance;
    }

    /**
     * Generate Stripe Checkout Session requests.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createStripeCheckoutSessionHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let session: IStripeEntity;

        try
        {
            session = await this.service.createStripeCheckoutSession(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to generate stripe checkout session with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, session, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param pagination - Whether the outcome is paginated.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        const serviceResponse: ServiceResponse = new ServiceResponse(res)
            .setStatus(status);

        if (pagination)
        {
            const { data, pages } = outcome as IPaginatedResult<ICompany>;
            serviceResponse.setOutcome(data, pages);
        }
        else
        {
            serviceResponse.setOutcome(outcome);
        }

        serviceResponse.send();
    };

    /**
     * Handles the case when a payment is not found.
     *
     * @param res - The response object.
     * @param id - The ID of the payment.
     */
    // @ts-ignore
    private handleNotFound(res: Response, id?: string): void
    {
        const httpError: HttpError = new HttpError(HttpError.NOT_FOUND, `Payment with id ${id} not found`);
        new ServiceResponse(res, false)
            .setStatus(HttpStatuses.HTTP_STATUS_NOT_FOUND)
            .setOutcome(httpError)
            .send();
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
