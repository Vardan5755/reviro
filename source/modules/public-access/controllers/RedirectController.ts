import { NextFunction, Request, Response } from "express";

export interface RedirectController
{
    redirectHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}

