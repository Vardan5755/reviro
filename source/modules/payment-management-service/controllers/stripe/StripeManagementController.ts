import { NextFunction, Request, Response } from "express";

/**
 * Interface for the Stripe management controller.
 */
export interface StripeManagementController
{
    createStripeCustomer(req: Request, res: Response, next: NextFunction): Promise<void>;

    createStripeSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;

    cancelStripeSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;

    chargeCustomer(req: Request, res: Response, next: NextFunction): Promise<void>;

    getStripeCustomer(req: Request, res: Response, next: NextFunction): Promise<void>;

    getPrices(req: Request, res: Response, next: NextFunction): Promise<void>;

    addPaymentMethod(req: Request, res: Response, next: NextFunction): Promise<void>;

    handleWebhook(req: Request, res: Response, next: NextFunction): Promise<void>;
}
