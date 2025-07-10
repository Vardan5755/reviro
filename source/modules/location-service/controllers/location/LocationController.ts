import { Controller } from "@common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface LocationController extends Controller
{
    createSelfHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    fetchOldestReviewDateByLocationIdHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
