import { Controller } from "../../../common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface ReviewManagementController extends Controller
{
    syncPlaceDetailsHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
