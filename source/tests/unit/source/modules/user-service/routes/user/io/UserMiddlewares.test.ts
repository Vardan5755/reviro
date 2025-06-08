import {ValidationTargets} from "@common/io/enum/ValidationTargets";
import {authorize, verifyJwtToken} from "@common/middleware/AuthorizeMiddleware";
import {supportedHttpMethods} from "@common/middleware/CommonMiddleware";
import {validate} from "@common/middleware/ValidateMiddleware";
import {UserPermissions} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {UserMiddlewares} from "@modules/user-service/routes/user/io/UserMiddlewares";
import {UserDataValidator} from "@modules/user-service/services/user/validator/UserDataValidator";
import {HttpMethods} from "@utils/http/HttpMethods";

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

jest.mock("@modules/user-service/services/user/validator/UserDataValidator", () => ({
    UserDataValidator: {
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true)
    }
}));

describe("UserMiddlewares", (): void => {
    const req = {body: {}, params: {id: "123"}} as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void => {
        expect(UserMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = UserMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(UserPermissions.CREATE_USER, UserPermissions.CREAT_USER_STRICT);
        expect(authorize).toHaveBeenCalledWith(UserPermissions.RESEND_USER_ONBOARDING_EMAIL);
        expect(authorize).toHaveBeenCalledWith(
            UserPermissions.READ_USER,
            UserPermissions.READ_USER_STRICT,
            UserPermissions.READ_USER_SELF,
        );
        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = UserMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            UserPermissions.READ_USER,
            UserPermissions.READ_USER_STRICT,
            UserPermissions.READ_USER_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define emailMiddlewares middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = UserMiddlewares.create.emailMiddlewares;

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(UserPermissions.RESEND_USER_ONBOARDING_EMAIL);
        expect(validate).toHaveBeenCalled();
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        UserDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        UserDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = UserMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(UserPermissions.CREATE_USER, UserPermissions.CREAT_USER_STRICT);
        expect(authorize).toHaveBeenCalledWith(UserPermissions.RESEND_USER_ONBOARDING_EMAIL);
        expect(authorize).toHaveBeenCalledWith(
            UserPermissions.READ_USER,
            UserPermissions.READ_USER_STRICT,
            UserPermissions.READ_USER_SELF,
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
        ] = UserMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            UserPermissions.DELETE_USER,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void => {
        expect(UserMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            UserPermissions.READ_USER,
            UserPermissions.READ_USER_STRICT,
            UserPermissions.READ_USER_SELF
        );
    });
});
