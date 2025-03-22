import { PartnerMiddlewares } from "@modules/fulfillment-service/routes/partner/io/PartnerMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { PartnerPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import { PartnerDataValidator } from "@modules/fulfillment-service/services/partner/validator/PartnerDataValidator";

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

jest.mock("@modules/fulfillment-service/services/partner/validator/PartnerDataValidator", () => ({
    PartnerDataValidator: {
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true)
    }
}));

describe("PartnerMiddlewares", (): void =>
{
    const req = { body: {}, params: { id: "123" } } as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void =>
    {
        expect(PartnerMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = PartnerMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            PartnerPermissions.CREATE_PARTNER
        );

        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware
        ] = PartnerMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            PartnerPermissions.READ_PARTNER,
            PartnerPermissions.READ_PARTNER_SELF,
            PartnerPermissions.READ_PARTNER_STRICT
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

        PartnerDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        PartnerDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = PartnerMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            PartnerPermissions.UPDATE_PARTNER,
            PartnerPermissions.UPDATE_PARTNER_SELF,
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
        ] = PartnerMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            PartnerPermissions.DELETE_PARTNER,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void =>
    {
        expect(PartnerMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            PartnerPermissions.READ_PARTNER,
            PartnerPermissions.READ_PARTNER_STRICT,
            PartnerPermissions.READ_PARTNER_SELF
        );
    });
});
