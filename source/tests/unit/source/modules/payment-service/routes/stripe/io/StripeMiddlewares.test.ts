import { StripeMiddlewares } from "@modules/payment-service/routes/stripe/io/StripeMiddlewares";
import { authorize } from "@common/middleware/AuthorizeMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { PaymentPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    PaymentDataValidator
} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";

jest.mock("@common/middleware/AuthorizeMiddleware", () => ({
    authorize: jest.fn(() => jest.fn()),
    verifyJwtToken: jest.fn(() => jest.fn())
}));

jest.mock("@common/middleware/CommonMiddleware", () => ({
    supportedHttpMethods: jest.fn(() => jest.fn())
}));

jest.mock("@common/middleware/ValidateMiddleware", () => ({
    validate: jest.fn(() => jest.fn())
}));

jest.mock("@modules/location-service/services/location/validator/LocationDataValidator", () => ({
    LocationDataValidator: {
        validateBulkCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestParams: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true)
    }
}));

describe("StripeMiddlewares", (): void =>
{
    const req = { body: {}, params: { id: "123" } } as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define create middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = StripeMiddlewares.create.createCheckoutSession;

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(PaymentPermissions.CREATE_CHECKOUT_SESSION);
        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware,
            queryValidationMiddleware
        ] = StripeMiddlewares.fetch.fetchInvoicesByStripeId;

        const queryValidationMiddlewareMock = jest.fn(queryValidationMiddleware);

        const validateMock = jest.fn(validate);

        PaymentDataValidator.validateGetInvoicesByStripeIdRequestQuery = jest.fn().mockReturnValue(validateMock);

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        await queryValidationMiddlewareMock(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            PaymentPermissions.READ_STRIPE_INVOICE,
            PaymentPermissions.READ_STRIPE_INVOICE_SELF
        );
        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
        expect(queryValidationMiddlewareMock).toHaveBeenCalled();
    });
});
