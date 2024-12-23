import { NextFunction, Request, Response } from "express";

/**
 * Controller interface for handling OAuth operations.
 */
export interface OAuthLoginController
{
    oauthLoginHandler: (req: Request, res: Response, next: NextFunction) => void;

    oauthCallbackHandler: (req: Request, res: Response, next: NextFunction) => Promise<void>;

    oauthLoginCallbackHandler: (req: Request, res: Response, next: NextFunction) => void;
}
