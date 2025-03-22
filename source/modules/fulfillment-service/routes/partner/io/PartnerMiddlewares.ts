import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    PartnerPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    PartnerDataValidator
} from "@modules/fulfillment-service/services/partner/validator/PartnerDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const PartnerMiddlewares = {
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
            authorize(PartnerPermissions.CREATE_PARTNER),
            (req: Request, res: Response, next: NextFunction): void => validate(PartnerDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                PartnerPermissions.READ_PARTNER,
                PartnerPermissions.READ_PARTNER_SELF,
                PartnerPermissions.READ_PARTNER_STRICT,
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(PartnerDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                PartnerPermissions.UPDATE_PARTNER,
                PartnerPermissions.UPDATE_PARTNER_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(PartnerDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(PartnerDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(PartnerPermissions.DELETE_PARTNER),
            (req: Request, res: Response, next: NextFunction): void => validate(PartnerDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [
            authorize(
                PartnerPermissions.READ_PARTNER,
                PartnerPermissions.READ_PARTNER_STRICT,
                PartnerPermissions.READ_PARTNER_SELF
            )
        ]
    }
};
