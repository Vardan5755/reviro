import { Controller } from "@common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface ReviewerManagementController extends Controller
{
    fetchProfileHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
