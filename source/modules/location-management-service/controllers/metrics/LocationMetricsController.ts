import { NextFunction, Request, Response } from "express";

export interface LocationMetricsController
{
    fetchByIdHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    calculateCompanyMetricsHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
