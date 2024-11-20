import {
    IVerifiedRequest
} from "@modules/authentication-management-service/authorization/authorize/io/IVerifiedRequest";
import { NextFunction, Request, Response } from "express";

/**
 * Controller interface for handling local authentication operations.
 */
export interface LocalLoginController
{
    loginAuthHandler: (req: Request, res: Response, next: NextFunction) => void;

    loginHandler: (req: Request, res: Response, next: NextFunction) => Promise<void>;

    logoutHandler: (req: IVerifiedRequest, res: Response, next: NextFunction) => Promise<void>;
}
