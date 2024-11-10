import { Controller } from "@common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface CustomerManagementController extends Controller
{
    onboardHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
