import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    NgoPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    NgoDataValidator
} from "@modules/ngo-service/services/validator/NgoDataValidator";

import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const NgoMiddlewares = {
    common: {
        idRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT),
            verifyJwtToken()
        ],
        fetchAllMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        createMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            verifyJwtToken()
        ],
        parentIdRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ]
    },
    create: {
        createMiddlewares: [
            authorize(NgoPermissions.CREATE_NGO),
            (req: Request, res: Response, next: NextFunction): void => validate(NgoDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                NgoPermissions.READ_NGO,
                NgoPermissions.READ_NGO_STRICT,
                NgoPermissions.READ_NGO_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(NgoDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ],
        parentIdRouteMiddlewares: [
            authorize(
                NgoPermissions.READ_NGO,
                NgoPermissions.READ_NGO_STRICT,
                NgoPermissions.READ_NGO_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(NgoDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                NgoPermissions.UPDATE_NGO,
                NgoPermissions.UPDATE_NGO_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(NgoDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(NgoDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(NgoPermissions.DELETE_NGO),
            (req: Request, res: Response, next: NextFunction): void => validate(NgoDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(NgoPermissions.READ_NGO, NgoPermissions.READ_NGO_STRICT, NgoPermissions.READ_NGO_SELF)]
    }
};
