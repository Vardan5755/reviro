import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    BillingPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    BillingDataValidator
} from "@modules/payment-service/services/billing/validator/BillingDataValidator";

import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const BillingMiddlewares = {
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
        ]
    },
    create: {
        createMiddlewares: [
            authorize(BillingPermissions.CREATE_BILLING),
            (req: Request, res: Response, next: NextFunction): void => validate(BillingDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                BillingPermissions.READ_BILLING,
                BillingPermissions.READ_BILLING_STRICT,
                BillingPermissions.READ_BILLING_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(BillingDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                BillingPermissions.UPDATE_BILLING,
                BillingPermissions.UPDATE_BILLING_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(BillingDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(BillingDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(BillingPermissions.DELETE_BILLING),
            (req: Request, res: Response, next: NextFunction): void => validate(BillingDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(BillingPermissions.READ_BILLING, BillingPermissions.READ_BILLING_STRICT, BillingPermissions.READ_BILLING_SELF)]
    }
};
