import { NgoMiddlewares } from "@modules/ngo-service/routes/io/NgoMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { NgoPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ValidationTargets } from "@common/io/ValidationTargets";
import {
    NgoDataValidator
} from "@modules/ngo-service/services/validator/NgoDataValidator";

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

jest.mock("@modules/ngo-service/services/validator/NgoDataValidator", () => ({
    NgoDataValidator: {
        validateCreateRequestBody: jest.fn(():boolean => true),
        validateFetchByIdRequestBody: jest.fn(():boolean => true),
        validateUpdateRequestBody: jest.fn(():boolean => true),
        validateUpdateRequestParams: jest.fn(():boolean => true),
        validateDeleteRequestBody: jest.fn(():boolean => true),
    }
}));

describe("UserMiddlewares", ():void => {
    it("should define common middlewares", ():void  => {
        expect(NgoMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async ():Promise<void> => {
        const [authMiddleware,validationMiddleware] = NgoMiddlewares.create.createMiddlewares;

        const req = { body: {} } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            NgoPermissions.CREATE_NGO
        );

        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware] = NgoMiddlewares.fetch.fetchByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            NgoPermissions.READ_NGO,
            NgoPermissions.READ_NGO_STRICT,
            NgoPermissions.READ_NGO_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define fetch middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware] = NgoMiddlewares.fetch.parentIdRouteMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            NgoPermissions.READ_NGO,
            NgoPermissions.READ_NGO_STRICT,
            NgoPermissions.READ_NGO_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        NgoDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        NgoDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [, validationBodyMiddleware, validationParamsMiddleware] = NgoMiddlewares.update.updateByIdMiddlewares;

        const req = { body: {}, params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            NgoPermissions.UPDATE_NGO,
            NgoPermissions.UPDATE_NGO_SELF,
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


    it("should define delete middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware] = NgoMiddlewares.delete.deleteByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            NgoPermissions.DELETE_NGO,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", ():void => {
        expect(NgoMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            NgoPermissions.READ_NGO,
            NgoPermissions.READ_NGO_STRICT,
            NgoPermissions.READ_NGO_SELF
        );
    });
});
