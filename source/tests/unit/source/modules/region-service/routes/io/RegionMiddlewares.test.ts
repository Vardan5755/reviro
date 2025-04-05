import {RegionMiddlewares} from "@modules/region-service/routes/io/RegionMiddlewares";
import {authorize, verifyJwtToken} from "@common/middleware/AuthorizeMiddleware";
import {supportedHttpMethods} from "@common/middleware/CommonMiddleware";
import {validate} from "@common/middleware/ValidateMiddleware";
import {RegionPermissions} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {HttpMethods} from "@utils/http/HttpMethods";
import {ValidationTargets} from "@common/io/enum/ValidationTargets";
import {RegionDataValidator} from "@modules/region-service/services/validator/RegionDataValidator";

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

jest.mock("@modules/region-service/services/validator/RegionDataValidator", () => ({
    RegionDataValidator: {
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true)
    }
}));

describe("RegionMiddlewares", (): void => {
    const req = {body: {}, params: {id: "123"}} as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void => {
        expect(RegionMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = RegionMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            RegionPermissions.CREATE_REGION
        );

        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = RegionMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            RegionPermissions.READ_REGION,
            RegionPermissions.READ_REGION_SELF,
            RegionPermissions.READ_REGION_STRICT
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        RegionDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        RegionDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = RegionMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            RegionPermissions.UPDATE_REGION,
            RegionPermissions.UPDATE_REGION_SELF,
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

    it("should define delete middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = RegionMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            RegionPermissions.DELETE_REGION,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void => {
        expect(RegionMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            RegionPermissions.READ_REGION,
            RegionPermissions.READ_REGION_SELF,
            RegionPermissions.READ_REGION_STRICT
        );
    });
});
