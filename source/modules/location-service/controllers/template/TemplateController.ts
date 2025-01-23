import { NextFunction, Request, Response } from "express";

export interface TemplateController
{
    fetchByLocationId(req: Request, res: Response, next: NextFunction): Promise<void>;
}
