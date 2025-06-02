import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { RolePermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { RoleDataValidator } from "@modules/auth-service/role-management/services/roles/validator/RoleDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const RoleMiddlewares = {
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
            authorize(RolePermissions.CREATE_ROLE, RolePermissions.CREATE_ROLE_STRICT),
            (req: Request, res: Response, next: NextFunction): void => validate(RoleDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                RolePermissions.READ_ROLE,
                RolePermissions.READ_ROLE_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(RoleDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(RolePermissions.UPDATE_ROLE),
            (req: Request, res: Response, next: NextFunction): void => validate(RoleDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(RoleDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(RolePermissions.DELETE_ROLE),
            (req: Request, res: Response, next: NextFunction): void => validate(RoleDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(RolePermissions.READ_ROLE, RolePermissions.READ_ROLE_STRICT)]
    }
};
