import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    CompanyPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    CompanyMetricsDataValidator
} from "@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator";

import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const CompanyMetricsMiddlewares = {
    common: {
        idRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        fetchAllMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        fetchSingleMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                CompanyPermissions.READ_COMPANY,
                CompanyPermissions.READ_COMPANY_STRICT,
                CompanyPermissions.READ_COMPANY_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(CompanyMetricsDataValidator.validateFetchCompanyMetricsWithFilter.bind(null, { ...req.params, ...req.query }))(req, res, next)
        ],
        fetchSingleMiddlewares: [
            authorize(
                CompanyPermissions.READ_COMPANY,
                CompanyPermissions.READ_COMPANY_STRICT,
                CompanyPermissions.READ_COMPANY_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(CompanyMetricsDataValidator.validateFetchByIdRequestBody.bind(null, req.params))(req, res, next)
        ],
        fetchCustomerMetricsMiddlewares: [
            authorize(
                CompanyPermissions.READ_COMPANY,
                CompanyPermissions.READ_COMPANY_STRICT,
                CompanyPermissions.READ_COMPANY_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(CompanyMetricsDataValidator.validateCustomerMetricsRequestBody.bind(null, { ...req.params, ...req.query }))(req, res, next)
        ]
    }
};
