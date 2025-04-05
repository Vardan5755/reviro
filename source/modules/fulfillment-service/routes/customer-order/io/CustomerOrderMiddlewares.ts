import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    CustomerOrderPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    CustomerOrderDataValidator
} from "@modules/fulfillment-service/services/customer-order/validator/CustomerOrderDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const CustomerOrderMiddlewares = {
    common: {
        idRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT),
            verifyJwtToken()
        ],
        fetchAllMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        fetchInventoryMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        createMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            verifyJwtToken()
        ],
        bulkMiddlewares: [
            supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT),
            verifyJwtToken()
        ],
        parentIdRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ]
    },
    create: {
        createMiddlewares: [
            authorize(CustomerOrderPermissions.CREATE_CUSTOMER_ORDER),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerOrderDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ],
        assignBatchesMiddlewares: [
            authorize(CustomerOrderPermissions.ASSIGN_CUSTOMER_ORDER),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerOrderDataValidator.validateAssignBatchesRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerOrderDataValidator.validateAssignBatchesRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                CustomerOrderPermissions.READ_CUSTOMER_ORDER,
                CustomerOrderPermissions.READ_CUSTOMER_ORDER_SELF,
                CustomerOrderPermissions.READ_CUSTOMER_ORDER_STRICT,
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerOrderDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER,
                CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER_SELF,
                CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerOrderDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerOrderDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ],
        bulkUpdateMiddlewares: [
            authorize(
                CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER,
                CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER_SELF,
                CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerOrderDataValidator.validateBulkUpdateStatusRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(CustomerOrderPermissions.DELETE_CUSTOMER_ORDER),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerOrderDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [
            authorize(
                CustomerOrderPermissions.READ_CUSTOMER_ORDER,
                CustomerOrderPermissions.READ_CUSTOMER_ORDER_STRICT,
                CustomerOrderPermissions.READ_CUSTOMER_ORDER_SELF
            )
        ]
    }
};
