import { NextFunction, Request, Response } from "express";

/**
 * Interface for the Stripe management controller.
 */
export interface StripeController
{
    createStripeCustomerHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    createStripeSubscriptionHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    cancelStripeSubscriptionHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    getStripeCustomerHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    getPricesHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    addPaymentMethodHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    createStripeCheckoutSessionHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    fetchInvoicesHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
