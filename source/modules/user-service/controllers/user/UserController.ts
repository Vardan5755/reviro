import { Controller } from "@common/controller/Controller";
import { CustomRequest } from "@utils/http/CustomRequest";
import { NextFunction, Response } from "express";

export interface UserController extends Controller
{
    resendOnboardingEmailHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;
}
