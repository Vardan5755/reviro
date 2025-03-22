import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    TemplatePermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    TemplateDataValidator
} from "@modules/location-service/services/template/validator/TemplateDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

/**
 * The middlewares for the template routes.
 */
export const TemplateMiddlewares = {
    common: {
        idRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                TemplatePermissions.READ_TEMPLATE,
                TemplatePermissions.READ_TEMPLATE_STRICT,
                TemplatePermissions.READ_TEMPLATE_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(TemplateDataValidator.validateFetchByLocationIdRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(TemplateDataValidator.validateFetchByLocationIdRequestQuery.bind(null, req.query), ValidationTargets.QUERY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(TemplateDataValidator.validateFetchByLocationIdRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    }
};
