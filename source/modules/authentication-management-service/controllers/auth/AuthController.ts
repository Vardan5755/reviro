import {
    IVerifiedRequest
} from "@modules/authentication-management-service/authorization/authorize/io/IVerifiedRequest";
import { NextFunction, Request, Response } from "express";

/**
 * Controller interface for handling authentication operations.
 */
export interface AuthController
{
    fetchProfileHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    afterLoginHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void>;

    refreshJwtTokenHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void>;
}
