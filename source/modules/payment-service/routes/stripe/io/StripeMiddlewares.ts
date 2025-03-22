import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    PaymentPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    PaymentDataValidator
} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const StripeMiddlewares = {
    common: {
        fetchInvoicesByStripeId: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        createCheckoutSession: [
            supportedHttpMethods(HttpMethods.POST),
            verifyJwtToken()
        ]
    },
    create: {
        createCheckoutSession: [
            authorize(PaymentPermissions.CREATE_CHECKOUT_SESSION),
            (req: Request, res: Response, next: NextFunction): void => validate(PaymentDataValidator.validateCheckoutSessionRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchInvoicesByStripeId: [
            authorize(
                PaymentPermissions.READ_STRIPE_INVOICE,
                PaymentPermissions.READ_STRIPE_INVOICE_SELF
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(PaymentDataValidator.validateGetInvoicesByStripeIdRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(PaymentDataValidator.validateGetInvoicesByStripeIdRequestQuery.bind(null, req.query), ValidationTargets.QUERY)(req, res, next)
        ]
    }
};
