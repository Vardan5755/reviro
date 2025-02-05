import { NextFunction, Request, Response } from "express";

/**
 * Interface for the Stripe management controller.
 */
export interface StripeControllerSelf
{
    createStripeCheckoutSessionHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
