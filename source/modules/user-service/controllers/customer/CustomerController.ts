import { Controller } from "@common/controller/Controller";
import { CustomRequest } from "@utils/http/CustomRequest";
import { NextFunction, Request, Response } from "express";

export interface CustomerController extends Controller
{
    onboardHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;

    resendOnboardingEmailHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;

    selfOnboardHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;

    fetchCurrentStateByEmailHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    buildSelfOnboardingURLHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
