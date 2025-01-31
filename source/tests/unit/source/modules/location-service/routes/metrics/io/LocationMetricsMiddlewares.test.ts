import { LocationMetricsMiddlewares } from "@modules/location-service/routes/metrics/io/LocationMetricsMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { LocationPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ValidationTargets } from "@common/io/ValidationTargets";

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

jest.mock("@modules/location-service/services/metrics/validator/LocationMetricsDataValidator", () => ({
    LocationMetricsDataValidator: {
        validateCreateRequestBody: jest.fn(():boolean => true),
        validateUpdateRequestBody: jest.fn(():boolean => true),
        validateFetchByIdRequestParams: jest.fn(():boolean => true),
        outputValidate: jest.fn(():boolean => true),
        validateFetchLocationMetricsForCompany: jest.fn(():boolean => true),
        validateFetchLocationMetricsWithFilterParams: jest.fn(():boolean => true),
        validateFetchLocationMetricsWithFilterQuery: jest.fn(():boolean => true),
    }
}));

describe("LocationMetricsMiddlewares", ():void => {
    it("should define common middlewares", ():void  => {
        expect(LocationMetricsMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(verifyJwtToken).toHaveBeenCalled();
    });


    it("should define fetchByIdMiddlewares middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware,validationParamsMiddleware] = LocationMetricsMiddlewares.fetch.fetchByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            LocationPermissions.READ_LOCATION,
            LocationPermissions.READ_LOCATION_STRICT,
            LocationPermissions.READ_LOCATION_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.BODY
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.QUERY
        );
    });

    it("should define fetchSingleMiddlewares middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware] = LocationMetricsMiddlewares.fetch.fetchSingleMiddlewares;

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
});
