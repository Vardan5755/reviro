import { Controller } from "../../../common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface NgoManagementController extends Controller
{
    fetchByCompanyIdHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    fetchByLocationIdHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}

