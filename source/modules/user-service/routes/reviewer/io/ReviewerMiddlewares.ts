import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    ReviewerPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    ReviewerDataValidator
} from "@modules/user-service/services/reviewer/validator/ReviewerDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const ReviewerMiddlewares = {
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
            authorize(ReviewerPermissions.CREATE_REVIEWER),
            (req: Request, res: Response, next: NextFunction): void => validate(ReviewerDataValidator.validateCreateRequestBody.bind(null, req.body))(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                ReviewerPermissions.READ_REVIEWER,
                ReviewerPermissions.READ_REVIEWER_STRICT,
                ReviewerPermissions.READ_REVIEWER_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(ReviewerDataValidator.validateFetchByIdRequestBody.bind(null, req.params))(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                ReviewerPermissions.UPDATE_REVIEWER,
                ReviewerPermissions.UPDATE_REVIEWER_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(ReviewerDataValidator.validateUpdateRequestBody.bind(null, { ...req.body, ...req.params }))(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(ReviewerPermissions.DELETE_REVIEWER),
            (req: Request, res: Response, next: NextFunction): void => validate(ReviewerDataValidator.validateDeleteRequestBody.bind(null, req.params))(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(ReviewerPermissions.READ_REVIEWER, ReviewerPermissions.READ_REVIEWER_STRICT, ReviewerPermissions.READ_REVIEWER_SELF)]
    }
};
