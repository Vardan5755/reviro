import { HttpError } from "@errors/HttpError";
import { InstantiationError } from "@errors/InstantiationError";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import {
    StripeController
} from "@modules/payment-service/controllers/stripe/StripeController";
import {
    StripeServiceImpl
} from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import {
    IStripeEntity
} from "@modules/payment-service/services/stripe/io/IStripe";
import {
    StripeService
} from "@modules/payment-service/services/stripe/StripeService";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import dotenv from "dotenv";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import process from "node:process";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

dotenv.config();

/**
 * Controller class for handling payment-related operations.
 * This class provides methods to create, delete, retrieve, and assign payments.
 */
export class StripeControllerImpl implements StripeController
{
    /**
     * The singleton instance of StripeController.
     * @private
     */
    private static instance: StripeController;

    /**
     * The StripeService instance to use for payment operations.
     * @private
     */
    private service: StripeService;

    /**
     * Constructs a new StripeController instance.
     *
     * @param service - The StripeService instance to use for payment operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: StripeService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of StripeController.
     *
     * @returns The singleton instance of StripeController.
     */
    public static getInstance(): StripeController
    {
        if (!StripeControllerImpl.instance)
        {
            StripeControllerImpl.instance = new StripeControllerImpl(StripeServiceImpl.getInstance(), Enforce);
        }

        return StripeControllerImpl.instance;
    }

    /**
     * Create Stripe Customer requests.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createStripeCustomerHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: IStripeEntity;

        try
        {
            customer = await this.service.createStripeCustomer(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create stripe customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Create Subscription requests.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createStripeSubscriptionHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            await this.service.createCustomerSubscriptions(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create stripe subscription with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, {}, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Cancel Subscription requests.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public cancelStripeSubscriptionHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: IStripeEntity;

        try
        {
            subscription = await this.service.cancelStripeSubscription(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to cancel stripe subscription with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, subscription, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Add Payment Method.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public addPaymentMethodHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let portalUrl: string;

        try
        {
            portalUrl = await this.service.addPaymentMethod({
                ...req.params,
                ...req.query,
                return_url: req.get("Referrer") || req.get("Referer") || process.env.FRONTEND_HOST
            });
        }
        catch (error)
        {
            logger.error(`Failed to get stripe customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, { url: portalUrl }, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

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
     * Fetch Invoices.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchInvoicesHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let invoices: IPaginatedResult<IStripeEntity>;

        try
        {
            invoices = await this.service.fetchInvoices(req.params, req.query);
        }
        catch (error)
        {
            logger.error(`Failed to get stripe invoices with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, invoices, true, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Get Stripe customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public getStripeCustomerHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: IStripeEntity;

        try
        {
            customer = await this.service.getStripeCustomer(req.params);
        }
        catch (error)
        {
            logger.error(`Failed to get stripe customer with error: ${error.message}`);
            next(error);

            return;
        }

        // TODO: Handle the case when the customer is not found.
        if (!customer)
        {
            this.handleNotFound(res, req.params.id);
        }

        this.handleSuccessResponse(res, customer, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * get Stripe prices based on query params.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public getPricesHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let prices: IStripeEntity[];

        try
        {
            prices = await this.service.getPrices(req.query);
        }
        catch (error)
        {
            logger.error(`Failed to get stripe prices with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, prices, false, HttpStatuses.HTTP_STATUS_CREATED);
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
