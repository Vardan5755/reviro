import { BillingMiddlewares } from "@modules/payment-service/routes/billing/io/BillingMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { BillingPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    BillingDataValidator
} from "@modules/payment-service/services/billing/validator/BillingDataValidator";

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

describe("BillingMiddlewares", (): void =>
{
    const req = { body: {}, params: { id: "123" } } as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void =>
    {
        expect(BillingMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = BillingMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(BillingPermissions.CREATE_BILLING);
        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = BillingMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            BillingPermissions.READ_BILLING,
            BillingPermissions.READ_BILLING_STRICT,
            BillingPermissions.READ_BILLING_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> =>
    {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        BillingDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        BillingDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = BillingMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            BillingPermissions.UPDATE_BILLING,
            BillingPermissions.UPDATE_BILLING_SELF,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.BODY
        );
        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define delete middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = BillingMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            BillingPermissions.DELETE_BILLING,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void =>
    {
        expect(BillingMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            BillingPermissions.READ_BILLING,
            BillingPermissions.READ_BILLING_STRICT,
            BillingPermissions.READ_BILLING_SELF
        );
    });
});
