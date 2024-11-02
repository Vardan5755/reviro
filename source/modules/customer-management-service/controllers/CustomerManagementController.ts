import { Controller } from "../../../common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface CustomerManagementController extends Controller
{
    onboardCustomerHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
