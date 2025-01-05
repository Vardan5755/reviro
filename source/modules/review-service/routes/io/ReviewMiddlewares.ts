import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { ValidationError } from "@errors/ValidationError";
import {
    ReviewPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    ReviewDataValidator
} from "@modules/review-service/services/validator/ReviewDataValidator";

import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";
import { ValidationResult } from "joi";

export const ReviewMiddlewares = {
    common: {
        idRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT),
            verifyJwtToken()
        ],
        fetchAllMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        createMiddlewares: [supportedHttpMethods(HttpMethods.POST)],
        syncPlaceDetailsMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            verifyJwtToken()
        ],
        fetchByHeroboardIdMiddlewares: [supportedHttpMethods(HttpMethods.GET)]
    },
    create: {
        createMiddlewares: [
            (req: Request, _res: Response, next: NextFunction): void =>
            {
                const validationResult: ValidationResult = ReviewDataValidator.validateCreateRequestBody.bind(null, req.body)();

                if (validationResult.error)
                {
                    next(new ValidationError(ValidationError.INPUT, validationResult.error.message));

                    return;
                }

                req.body = validationResult.value;
                next();
            }
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                ReviewPermissions.READ_REVIEW,
                ReviewPermissions.READ_REVIEW_STRICT,
                ReviewPermissions.READ_REVIEW_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(ReviewDataValidator.validateFetchByIdRequestBody.bind(null, req.params))(req, res, next)
        ],
        fetchByHeroboardIdMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(ReviewDataValidator.validateFetchByHeroboardIdRequestBody.bind(null, req.query))(req, res, next)]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                ReviewPermissions.UPDATE_REVIEW,
                ReviewPermissions.UPDATE_REVIEW_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(ReviewDataValidator.validateUpdateRequestBody.bind(null, { ...req.body, ...req.params }))(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(ReviewPermissions.DELETE_REVIEW),
            (req: Request, res: Response, next: NextFunction): void => validate(ReviewDataValidator.validateDeleteRequestBody.bind(null, req.params))(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(ReviewPermissions.READ_REVIEW, ReviewPermissions.READ_REVIEW_STRICT, ReviewPermissions.READ_REVIEW_SELF)]
    },
    sync: {
        syncPlaceDetailsMiddlewares: [authorize(ReviewPermissions.SYNC_REVIEWS)]
    }
};
