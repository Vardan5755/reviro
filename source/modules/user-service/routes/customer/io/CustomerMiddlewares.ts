import { ApiKeyHeader } from "@common/io/enum/IApiKeys";
import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authenticateApiKey,
    authenticatePublicApiKey,
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { CustomerPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { CustomerDataValidator } from "@modules/user-service/services/customer/validator/CustomerDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import dotenv from "dotenv";
import { NextFunction, Request, Response } from "express";

dotenv.config();

export const CustomerMiddlewares = {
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
        ],
        onboardMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            verifyJwtToken()
        ],
        resentEmailMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            authenticatePublicApiKey(process.env.PUBLIC_API_KEY, ApiKeyHeader.X_API_KEY)
        ],
        buildSelfOnboardingURLMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            authenticateApiKey(process.env.ADVERSUS_API_KEY, ApiKeyHeader.X_API_KEY)
        ]
    },
    create: {
        createMiddlewares: [
            authorize(CustomerPermissions.CREATE_CUSTOMER),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ],
        onboardMiddlewares: [
            authorize(CustomerPermissions.ONBOARD_CUSTOMER),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateOnboardCustomerRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ],
        emailMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)],
        buildSelfOnboardingURLMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateBuildSelfOnboardingURLRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                CustomerPermissions.READ_CUSTOMER,
                CustomerPermissions.READ_CUSTOMER_STRICT,
                CustomerPermissions.READ_CUSTOMER_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                CustomerPermissions.UPDATE_CUSTOMER,
                CustomerPermissions.UPDATE_CUSTOMER_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(CustomerPermissions.DELETE_CUSTOMER),
            (req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [authorize(CustomerPermissions.READ_CUSTOMER, CustomerPermissions.READ_CUSTOMER_STRICT, CustomerPermissions.READ_CUSTOMER_SELF)]
    }
};
