import { NextFunction, Request, Response } from "express";

/**
 * Interface for the Stripe webhook management controller.
 */
export interface StripeWebhookController
{
    handleWebhook(req: Request, res: Response, next: NextFunction): Promise<void>;
}
