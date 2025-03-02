import { LocationSelfMiddlewares } from "@modules/location-service/routes/location/io/LocationMiddlewaresSelf";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { HttpMethods } from "@utils/http/HttpMethods";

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
        validateDeleteRequestBody: jest.fn((): boolean => true),
        validateBulkCreateSelfRequestBody: jest.fn((): boolean => true)
    }
}));

describe("LocationMiddlewaresSelf", (): void =>
{
    it("should define common middlewares", (): void =>
    {
        expect(LocationSelfMiddlewares.common.idRouteMiddlewares).toHaveLength(1);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
    });

    it("should define create middlewares", async (): Promise<void> =>
    {
        const [validationMiddleware] = LocationSelfMiddlewares.create.createMiddlewares;

        const req = { body: {} } as any;
        const res = {} as any;
        const next = jest.fn();

        await validationMiddleware(req, res, next);

        expect(validate).toHaveBeenCalled();
    });
});
