import { Controller } from "@common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface OrderController extends Controller
{
    sendOrderZipEmailHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
