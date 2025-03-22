import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    CustomerPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    ContractDataValidator
} from "@modules/user-service/services/contract/validator/ContractDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const ContractMiddlewares = {
    common: {
        onboardMiddlewares: [supportedHttpMethods(HttpMethods.POST)],
        idRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        emailRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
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
        createMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(ContractDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)]
    },
    fetch: {
        fetchByIdMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(ContractDataValidator.validateGetByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)],
        fetchByEmailMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(ContractDataValidator.validateGetByEmailRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)]
    },
    all: {
        fetchAllMiddlewares: [authorize(CustomerPermissions.READ_CUSTOMER, CustomerPermissions.READ_CUSTOMER_STRICT, CustomerPermissions.READ_CUSTOMER_SELF)]
    }
};
