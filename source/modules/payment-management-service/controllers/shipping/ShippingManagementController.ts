import { Controller } from '@common/controller/Controller';
import { NextFunction, Request, Response } from 'express';

export interface ShippingManagementController extends Controller
{
    fetchByLocationId(req: Request, res: Response, next: NextFunction): Promise<void>;
}
