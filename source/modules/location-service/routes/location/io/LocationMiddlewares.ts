import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    LocationPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    LocationDataValidator
} from "@modules/location-service/services/location/validator/LocationDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const LocationMiddlewares = {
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
            authorize(LocationPermissions.CREATE_LOCATION),
            (req: Request, res: Response, next: NextFunction): void => validate(LocationDataValidator.validateBulkCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            // authorize(
            //     LocationPermissions.READ_LOCATION,
            //     LocationPermissions.READ_LOCATION_STRICT,
            //     LocationPermissions.READ_LOCATION_SELF
            // ),
            supportedHttpMethods(HttpMethods.GET),
            (req: Request, res: Response, next: NextFunction): void => validate(LocationDataValidator.validateFetchByIdRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                LocationPermissions.UPDATE_LOCATION,
                LocationPermissions.UPDATE_LOCATION_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(LocationDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(LocationDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(LocationPermissions.DELETE_LOCATION),
            (req: Request, res: Response, next: NextFunction): void => validate(LocationDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(LocationPermissions.READ_LOCATION, LocationPermissions.READ_LOCATION_STRICT, LocationPermissions.READ_LOCATION_SELF)]
    }
};
