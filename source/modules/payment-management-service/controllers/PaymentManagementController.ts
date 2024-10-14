import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { HttpError } from "../../../errors/HttpError";
import { PaymentManagementService } from "../services/PaymentManagementService";

// FIXME: remove the ts-ignore comments after doWithdrawal method is implemented
// @ts-ignore
const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling payment-related operations.
 * This class provides methods to create, delete, retrieve, and assign payments.
 */
export class PaymentManagementController
{
    private static instance: PaymentManagementController;
    // FIXME: remove the ts-ignore comments after doWithdrawal method is implemented
    // @ts-ignore
    private service: PaymentManagementService;

    /**
     * Constructs a new PaymentManagementController instance.
     *
     * @param service - The PaymentManagementService instance to use for payment operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: PaymentManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use PaymentManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of PaymentManagementController.
     *
     * @returns The singleton instance of PaymentManagementController.
     */
    public static getInstance(): PaymentManagementController
    {
        if (!PaymentManagementController.instance)
        {
            PaymentManagementController.instance = new PaymentManagementController(PaymentManagementService.getInstance(), Enforce);
        }

        return PaymentManagementController.instance;
    }

    /**
     * Handles withdrawal requests.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public withdrawalHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        // TODO: Implement the doWithdrawal method.
    };

    /**
     * Handles the callback from the payment service.
     * @param req
     * @param res
     * @param next
     */
    public callbackHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        // TODO: Implement the callbackHandler method.
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param status - The HTTP status code to set.
     */
    // FIXME: remove the ts-ignore comments after doWithdrawal method is implemented
    // @ts-ignore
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
    // FIXME: remove the ts-ignore comments after doWithdrawal method is implemented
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
