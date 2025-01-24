import { Controller } from "@common/controller/Controller";
import { CustomRequest } from "@utils/http/CustomRequest";
import { NextFunction, Response } from "express";

export interface CustomerController extends Controller
{
    onboardHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;

    resendOnboardingEmailHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;
}
