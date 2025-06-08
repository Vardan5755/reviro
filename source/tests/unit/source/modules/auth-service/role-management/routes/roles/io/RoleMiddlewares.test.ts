import {RoleMiddlewares} from "@modules/auth-service/role-management/routes/roles/io/RoleMiddlewares";
import {authorize, verifyJwtToken} from "@common/middleware/AuthorizeMiddleware";
import {supportedHttpMethods} from "@common/middleware/CommonMiddleware";
import {validate} from "@common/middleware/ValidateMiddleware";
import {RolePermissions} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {HttpMethods} from "@utils/http/HttpMethods";
import {ValidationTargets} from "@common/io/enum/ValidationTargets";
import {RoleDataValidator} from "@modules/auth-service/role-management/services/roles/validator/RoleDataValidator";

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

jest.mock("@modules/auth-service/role-management/services/roles/validator/RoleDataValidator", () => ({
    RoleDataValidator: {
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true)
    }
}));

describe("RoleMiddlewares", (): void => {
    const req = {body: {}, params: {id: "123"}} as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void => {
        expect(RoleMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = RoleMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(RolePermissions.CREATE_ROLE, RolePermissions.CREATE_ROLE_STRICT);
        expect(authorize).toHaveBeenCalledWith(RolePermissions.READ_ROLE, RolePermissions.READ_ROLE_STRICT);
        expect(authorize).toHaveBeenCalledWith(RolePermissions.UPDATE_ROLE);
        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = RoleMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            RolePermissions.READ_ROLE,
            RolePermissions.READ_ROLE_STRICT,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        RoleDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        RoleDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = RoleMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            RolePermissions.UPDATE_ROLE,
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
        ] = RoleMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            RolePermissions.DELETE_ROLE,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void => {
        expect(RoleMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            RolePermissions.READ_ROLE,
            RolePermissions.READ_ROLE_STRICT,
        );
    });
});
