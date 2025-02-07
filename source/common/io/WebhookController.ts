import { NextFunction, Request, Response } from "express";

export interface WebhookController
{
    handleWebhook(req: Request, res: Response, next: NextFunction): Promise<void>;
}
