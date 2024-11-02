import { Controller } from "../../../common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface UserManagementController extends Controller
{
    fetchUserProfileHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
