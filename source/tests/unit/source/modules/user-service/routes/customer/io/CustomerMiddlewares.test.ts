import { CustomerMiddlewares } from "@modules/user-service/routes/customer/io/CustomerMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { CustomerPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    CustomerDataValidator
} from "@modules/user-service/services/customer/validator/CustomerDataValidator";

jest.mock("@common/middleware/AuthorizeMiddleware", () => ({
    authorize: jest.fn(() => jest.fn()),
    verifyJwtToken: jest.fn(() => jest.fn()),
    authenticateApiKey:jest.fn(() => jest.fn())
}));

jest.mock("@common/middleware/CommonMiddleware", () => ({
    supportedHttpMethods: jest.fn(() => jest.fn())
}));

jest.mock("@common/middleware/ValidateMiddleware", () => ({
    validate: jest.fn(() => jest.fn())
}));

jest.mock("@modules/user-service/services/customer/validator/CustomerDataValidator", () => ({
    CustomerDataValidator: {
        validateOnboardCustomerRequestBody: jest.fn((): boolean => true),
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true),
        validateBuildSelfOnboardingURLRequestBody: jest.fn((): boolean => true)
    }
}));

describe("CustomerMiddlewares", (): void =>
{
    const req = { body: {}, params: { id: "123" } } as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void =>
    {
        expect(CustomerMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define buildSelfOnboardingURLMiddlewares middlewares", async (): Promise<void> =>
    {
        const [authMiddleware] = CustomerMiddlewares.create.buildSelfOnboardingURLMiddlewares;

        await authMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(CustomerPermissions.CREATE_CUSTOMER);
        expect(validate).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = CustomerMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(CustomerPermissions.CREATE_CUSTOMER);
        expect(validate).toHaveBeenCalled();
    });

    it("should define onboard middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = CustomerMiddlewares.create.onboardMiddlewares;

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(CustomerPermissions.ONBOARD_CUSTOMER);
        expect(validate).toHaveBeenCalled();
    });

    it("should define emailMiddlewares middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = CustomerMiddlewares.create.emailMiddlewares;

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(CustomerPermissions.ONBOARD_CUSTOMER);
        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = CustomerMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerPermissions.READ_CUSTOMER,
            CustomerPermissions.READ_CUSTOMER_STRICT,
            CustomerPermissions.READ_CUSTOMER_SELF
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

        CustomerDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        CustomerDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = CustomerMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerPermissions.UPDATE_CUSTOMER,
            CustomerPermissions.UPDATE_CUSTOMER_SELF,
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
        ] = CustomerMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerPermissions.DELETE_CUSTOMER,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void =>
    {
        expect(CustomerMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            CustomerPermissions.READ_CUSTOMER,
            CustomerPermissions.READ_CUSTOMER_STRICT,
            CustomerPermissions.READ_CUSTOMER_SELF
        );
    });
});
