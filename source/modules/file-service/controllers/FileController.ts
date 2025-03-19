import { CustomRequest } from "@utils/http/CustomRequest";
import { NextFunction, Response } from "express";

export interface FileController
{
    uploadHandler(req: CustomRequest, res: Response, next: NextFunction): Promise<void>;
}
