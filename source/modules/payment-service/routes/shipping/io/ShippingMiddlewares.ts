import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    ShippingPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    ShippingDataValidator
} from "@modules/payment-service/services/shipping/validator/ShippingDataValidator";

import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const ShippingMiddlewares = {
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
            authorize(ShippingPermissions.CREATE_SHIPPING),
            (req: Request, res: Response, next: NextFunction): void => validate(ShippingDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                ShippingPermissions.READ_SHIPPING,
                ShippingPermissions.READ_SHIPPING_STRICT,
                ShippingPermissions.READ_SHIPPING_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(ShippingDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                ShippingPermissions.UPDATE_SHIPPING,
                ShippingPermissions.UPDATE_SHIPPING_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(ShippingDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(ShippingDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(ShippingPermissions.DELETE_SHIPPING),
            (req: Request, res: Response, next: NextFunction): void => validate(ShippingDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(ShippingPermissions.READ_SHIPPING, ShippingPermissions.READ_SHIPPING_STRICT, ShippingPermissions.READ_SHIPPING_SELF)]
    }
};
