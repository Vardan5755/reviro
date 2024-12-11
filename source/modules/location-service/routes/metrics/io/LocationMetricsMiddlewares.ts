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
    LocationMetricsDataValidator
} from "@modules/location-service/services/metrics/validator/LocationMetricsDataValidator";

import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const LocationMetricsMiddlewares = {
    common: {
        idRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        singleMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                LocationPermissions.READ_LOCATION,
                LocationPermissions.READ_LOCATION_STRICT,
                LocationPermissions.READ_LOCATION_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(LocationMetricsDataValidator.validateFetchLocationMetricsWithFilter.bind(null, { ...req.params, ...req.query }))(req, res, next)
        ],
        fetchSingleMiddlewares: [
            authorize(
                LocationPermissions.READ_LOCATION,
                LocationPermissions.READ_LOCATION_STRICT,
                LocationPermissions.READ_LOCATION_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(LocationMetricsDataValidator.validateFetchByIdRequestBody.bind(null, req.params))(req, res, next)
        ]
    }
};
