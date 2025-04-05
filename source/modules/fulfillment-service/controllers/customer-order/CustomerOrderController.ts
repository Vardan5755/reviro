import { Controller } from "@common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface CustomerOrderController extends Controller
{
    updateStatusesBatchHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    assignBatchesToCustomerOrderHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}

