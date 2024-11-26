import { NextFunction, Request, Response } from "express";

export interface CompanyMetricsController
{
    fetchByIdHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    calculateCustomerMetricsHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
