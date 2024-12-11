import { NextFunction, Request, Response } from "express";

export interface CompanyMetricsController
{
    fetchByIdHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    fetchWithFiltersHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    fetchCustomerMetricsHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
