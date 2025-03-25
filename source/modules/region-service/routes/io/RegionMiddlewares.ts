import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    RegionPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    RegionDataValidator
} from "@modules/region-service/services/validator/RegionDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const RegionMiddlewares = {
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
            authorize(RegionPermissions.CREATE_REGION),
            (req: Request, res: Response, next: NextFunction): void => validate(RegionDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                RegionPermissions.READ_REGION,
                RegionPermissions.READ_REGION_SELF,
                RegionPermissions.READ_REGION_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(RegionDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                RegionPermissions.UPDATE_REGION,
                RegionPermissions.UPDATE_REGION_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(RegionDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(RegionDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(RegionPermissions.DELETE_REGION),
            (req: Request, res: Response, next: NextFunction): void => validate(RegionDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [
            authorize(
                RegionPermissions.READ_REGION,
                RegionPermissions.READ_REGION_SELF,
                RegionPermissions.READ_REGION_STRICT
            )
        ]
    }
};
