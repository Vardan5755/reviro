import { ValidationTargets } from "@common/io/ValidationTargets";
import {
    // authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
// import {
//     PermissionsForPermissions,
// } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";
import {
    PermissionDataValidator
} from "@modules/auth-service/role-management/services/permissions/validator/PermissionDataValidator";

export const PermissionMiddlewares = {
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
            // authorize(PermissionsForPermissions.CREATE_PERMISSION),
            (req: Request, res: Response, next: NextFunction): void => validate(PermissionDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            // authorize(
            //     PermissionsForPermissions.READ_PERMISSION,
            //     PermissionsForPermissions.READ_PERMISSION_STRICT
            // ),
            (req: Request, res: Response, next: NextFunction): void => validate(PermissionDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            // authorize(PermissionsForPermissions.UPDATE_PERMISSION),
            (req: Request, res: Response, next: NextFunction): void => validate(PermissionDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(PermissionDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            // authorize(PermissionsForPermissions.DELETE_PERMISSION),
            (req: Request, res: Response, next: NextFunction): void => validate(PermissionDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [
            // authorize(PermissionsForPermissions.READ_PERMISSION, PermissionsForPermissions.READ_PERMISSION_STRICT)
        ]
    }
};
