import {
    IVerifiedRequest
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { NextFunction, Response } from "express";

/**
 * Controller interface for handling authentication operations.
 */
export interface AuthController
{
    fetchProfileHandler(req: IVerifiedRequest, res: Response, next: NextFunction): Promise<void>;

    afterLoginHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void>;

    refreshJwtTokenHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void>;

    createHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void>;

    forgotHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void>;
}
