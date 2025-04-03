import { Controller } from "@common/controller/Controller";
import { NextFunction, Request, Response } from "express";

export interface ItemController extends Controller
{
    fetchInventoryHandler(req: Request, res: Response, next: NextFunction): Promise<void>;

    fetchInventoryByIdsHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
