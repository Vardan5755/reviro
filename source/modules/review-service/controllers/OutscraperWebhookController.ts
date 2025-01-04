import { NextFunction, Request, Response } from "express";

/**
 * Interface for the Outscraper webhook management controller.
 */
export interface OutscraperWebhookController
{
    handleWebhook(req: Request, res: Response, next: NextFunction): Promise<void>;
}
