import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { UserPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { UserDataValidator } from "@modules/user-service/services/user/validator/UserDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const UserMiddlewares = {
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
            authorize(UserPermissions.CREATE_USER, UserPermissions.CREAT_USER_STRICT),
            (req: Request, res: Response, next: NextFunction): void => validate(UserDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ],
        emailMiddlewares: [
            authorize(UserPermissions.RESEND_USER_ONBOARDING_EMAIL),
            (req: Request, res: Response, next: NextFunction): void => validate(UserDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                UserPermissions.READ_USER,
                UserPermissions.READ_USER_STRICT,
                UserPermissions.READ_USER_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(UserDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                UserPermissions.UPDATE_USER,
                UserPermissions.UPDATE_USER_SELF,
                UserPermissions.UPDATE_USER_STRICT,
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(UserDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(UserDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(UserPermissions.DELETE_USER),
            (req: Request, res: Response, next: NextFunction): void => validate(UserDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(UserPermissions.READ_USER, UserPermissions.READ_USER_STRICT, UserPermissions.READ_USER_SELF)]
    }
};
