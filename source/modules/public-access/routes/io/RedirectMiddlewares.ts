import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    RedirectDataValidator
} from "@modules/public-access/services/validator/RedirectDataValidator";
import { NextFunction, Request, Response } from "express";

export const RedirectMiddlewares = {
    common: {},
    redirect: {
        redirectMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(RedirectDataValidator.redirectQrAttributesValidate.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)]
    }
};
