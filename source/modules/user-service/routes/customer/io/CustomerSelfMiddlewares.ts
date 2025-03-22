import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    CustomerDataValidator
} from "@modules/user-service/services/customer/validator/CustomerDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const CustomerSelfMiddlewares = {
    common: {
        onboardMiddlewares: [supportedHttpMethods(HttpMethods.POST)],
        idRouteMiddlewares: [supportedHttpMethods(HttpMethods.GET)]
    },
    create: {
        onboardMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateSelfOnboardCustomerRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)]
    },
    fetch: {
        fetchByIdMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateGetCustomerByEmailRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)]
    }
};
