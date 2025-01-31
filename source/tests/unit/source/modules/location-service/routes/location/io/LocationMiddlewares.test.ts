import { LocationMiddlewares } from "@modules/location-service/routes/location/io/LocationMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { LocationPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import {ValidationTargets} from "@common/io/ValidationTargets";
import {
    LocationDataValidator
} from "@modules/location-service/services/location/validator/LocationDataValidator";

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
        validateBulkCreateRequestBody: jest.fn(():boolean => true),
        validateFetchByIdRequestParams: jest.fn(():boolean => true),
        validateFetchByIdRequestBody: jest.fn(():boolean => true),
        validateUpdateRequestBody: jest.fn(():boolean => true),
        validateUpdateRequestParams: jest.fn(():boolean => true),
        validateDeleteRequestBody: jest.fn(():boolean => true),
    }
}));

describe("LocationMiddlewares", ():void => {
    it("should define common middlewares", ():void  => {
        expect(LocationMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async ():Promise<void> => {
        const [authMiddleware, validationMiddleware] = LocationMiddlewares.create.createMiddlewares;

        const req = { body: {} } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(LocationPermissions.CREATE_LOCATION);
        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware] = LocationMiddlewares.fetch.fetchByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            LocationPermissions.READ_LOCATION,
            LocationPermissions.READ_LOCATION_STRICT,
            LocationPermissions.READ_LOCATION_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        LocationDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        LocationDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [, validationBodyMiddleware, validationParamsMiddleware] = LocationMiddlewares.update.updateByIdMiddlewares;

        const req = { body: {}, params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            LocationPermissions.UPDATE_LOCATION,
            LocationPermissions.UPDATE_LOCATION_SELF,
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
        const [authMiddleware, validationMiddleware] = LocationMiddlewares.delete.deleteByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            LocationPermissions.DELETE_LOCATION,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", ():void => {
        expect(LocationMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            LocationPermissions.READ_LOCATION,
            LocationPermissions.READ_LOCATION_STRICT,
            LocationPermissions.READ_LOCATION_SELF
        );
    });
});
