import { Controller } from "@common/controller/Controller";
import {NextFunction, Request, Response} from "express";

export interface CompanyController extends Controller
{
    fetchOldestReviewDateByCustomerIdHandler(req: Request, res: Response, next: NextFunction): Promise<void>;
}
