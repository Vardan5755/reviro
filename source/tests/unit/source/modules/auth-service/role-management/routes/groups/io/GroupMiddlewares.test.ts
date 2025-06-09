import {GroupMiddlewares} from "@modules/auth-service/role-management/routes/groups/io/GroupMiddlewares";
import {authorize, verifyJwtToken} from "@common/middleware/AuthorizeMiddleware";
import {supportedHttpMethods} from "@common/middleware/CommonMiddleware";
import {validate} from "@common/middleware/ValidateMiddleware";
import {GroupPermissions} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {HttpMethods} from "@utils/http/HttpMethods";
import {ValidationTargets} from "@common/io/enum/ValidationTargets";
import {GroupDataValidator} from "@modules/auth-service/role-management/services/groups/validator/GroupDataValidator";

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

jest.mock("@modules/auth-service/role-management/services/groups/validator/GroupDataValidator", () => ({
    GroupDataValidator: {
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true)
    }
}));

describe("GroupMiddlewares", (): void => {
    const req = {body: {}, params: {id: "123"}} as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void => {
        expect(GroupMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = GroupMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(GroupPermissions.CREATE_GROUP, GroupPermissions.CREATE_GROUP_STRICT);
        expect(authorize).toHaveBeenCalledWith(
            GroupPermissions.READ_GROUP,
            GroupPermissions.READ_GROUP_STRICT,
        );
        expect(authorize).toHaveBeenCalledWith(GroupPermissions.UPDATE_GROUP);
        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = GroupMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            GroupPermissions.READ_GROUP,
            GroupPermissions.READ_GROUP_STRICT,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        GroupDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        GroupDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = GroupMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            GroupPermissions.UPDATE_GROUP,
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
        ] = GroupMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            GroupPermissions.DELETE_GROUP,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void => {
        expect(GroupMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            GroupPermissions.READ_GROUP,
            GroupPermissions.READ_GROUP_STRICT,
        );
    });
});
