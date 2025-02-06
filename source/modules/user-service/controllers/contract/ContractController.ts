import { CustomRequest } from "@utils/http/CustomRequest";
import { NextFunction, Response } from "express";

export interface ContractController
{
    createHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;

    fetchByIdHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;

    fetchAllHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;

    fetchByEmailHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;
}
