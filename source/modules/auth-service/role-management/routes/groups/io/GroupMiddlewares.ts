import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";
import { GroupDataValidator } from "@modules/auth-service/role-management/services/groups/validator/GroupDataValidator";
import { GroupPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";

export const GroupMiddlewares = {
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
            authorize(GroupPermissions.CREATE_GROUP, GroupPermissions.CREATE_GROUP_STRICT),
            (req: Request, res: Response, next: NextFunction): void => validate(GroupDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                GroupPermissions.READ_GROUP,
                GroupPermissions.READ_GROUP_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(GroupDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(GroupPermissions.UPDATE_GROUP),
            (req: Request, res: Response, next: NextFunction): void => validate(GroupDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(GroupDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(GroupPermissions.DELETE_GROUP),
            (req: Request, res: Response, next: NextFunction): void => validate(GroupDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(GroupPermissions.READ_GROUP, GroupPermissions.READ_GROUP_STRICT)]
    }
};
