import { Controller } from "@common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface SubscriptionController extends Controller
{
    fetchByCompanyIdHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
