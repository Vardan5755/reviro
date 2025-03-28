import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    OrderPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    OrderDataValidator
} from "@modules/fulfillment-service/services/order/validator/OrderDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const OrderMiddlewares = {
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
            authorize(OrderPermissions.CREATE_ORDER),
            (req: Request, res: Response, next: NextFunction): void => validate(OrderDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                OrderPermissions.READ_ORDER,
                OrderPermissions.READ_ORDER_SELF,
                OrderPermissions.READ_ORDER_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(OrderDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                OrderPermissions.UPDATE_ORDER,
                OrderPermissions.UPDATE_ORDER_SELF,
                OrderPermissions.UPDATE_ORDER_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(OrderDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(OrderDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(
                OrderPermissions.DELETE_ORDER,
                OrderPermissions.DELETE_ORDER_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(OrderDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [
            authorize(
                OrderPermissions.READ_ORDER,
                OrderPermissions.READ_ORDER_SELF,
                OrderPermissions.READ_ORDER_STRICT
            )
        ]
    }
};
