import { Controller } from "@common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface ReviewController extends Controller
{
    syncPlaceDetailsHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
