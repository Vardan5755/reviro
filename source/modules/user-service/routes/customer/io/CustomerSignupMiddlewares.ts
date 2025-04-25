import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { CustomerDataValidator } from "@modules/user-service/services/customer/validator/CustomerDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const CustomerSignupMiddlewares = {
    common: {
        signupMiddlewares: [supportedHttpMethods(HttpMethods.POST)]
    },
    create: {
        signupMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(CustomerDataValidator.validateSignupCustomerRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)]
    }
};
