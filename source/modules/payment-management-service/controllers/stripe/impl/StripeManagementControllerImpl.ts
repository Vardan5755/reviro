import { HttpError } from "@errors/HttpError";
import { InstantiationError } from "@errors/InstantiationError";
import { createLogger } from "@utils/logger/Log";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { IStripeEntity } from "../../../services/io/IStripe";
import {
    StripeManagementServiceImpl
} from "../../../services/stripe/impl/StripeManagementServiceImpl";
import {
    StripeManagementService
} from "../../../services/stripe/StripeManagementService";
import { StripeManagementController } from "../StripeManagementController";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling payment-related operations.
 * This class provides methods to create, delete, retrieve, and assign payments.
 */
export class StripeManagementControllerImpl implements StripeManagementController
{
    /**
     * The singleton instance of StripeManagementController.
     * @private
     */
    private static instance: StripeManagementController;

    /**
     * The PaymentManagementService instance to use for payment operations.
     * @private
     */
    private service: StripeManagementService;

    /**
     * Constructs a new StripeManagementController instance.
     *
     * @param service - The PaymentManagementService instance to use for payment operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: StripeManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of StripeManagementController.
     *
     * @returns The singleton instance of StripeManagementController.
     */
    public static getInstance(): StripeManagementController
    {
        if (!StripeManagementControllerImpl.instance)
        {
            StripeManagementControllerImpl.instance = new StripeManagementControllerImpl(StripeManagementServiceImpl.getInstance(), Enforce);
        }

        return StripeManagementControllerImpl.instance;
    }

    /**
     * Create Stripe Customer requests.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createStripeCustomer: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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

        this.handleSuccessResponse(res, customer, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Create Subscription requests.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createStripeSubscription: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let subscription: IStripeEntity;

        try
        {
            subscription = await this.service.createStripeSubscription(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create stripe subscription with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, subscription, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Cancel Subscription requests.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public cancelStripeSubscription: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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

        this.handleSuccessResponse(res, subscription, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Create charge stripe customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public chargeCustomer: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let chargeCustomer: IStripeEntity;

        try
        {
            chargeCustomer = await this.service.chargeCustomer(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create stripe charge customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, chargeCustomer, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Add Payment Method.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public addPaymentMethod: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let paymentMethod: IStripeEntity;

        try
        {
            paymentMethod = await this.service.addPaymentMethod({
                stripe_id: req.body.stripe_id,
                card_data: req.body.card_data,
                company_id: req.body.company_id
            });
        }
        catch (error)
        {
            logger.error(`Failed to get stripe customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, paymentMethod, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Get Stripe customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public getStripeCustomer: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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

        this.handleSuccessResponse(res, customer, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * get Stripe prices based on query params.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public getPrices: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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

        this.handleSuccessResponse(res, prices, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the webhook from the payment service.
     * @param req
     * @param res
     * @param next
     */
    public handleWebhook: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param status - The HTTP status code to set.
     */
    private handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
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
