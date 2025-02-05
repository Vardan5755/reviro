import { CustomerSelfMiddlewares } from "@modules/user-service/routes/customer/io/CustomerSelfMiddlewares";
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

jest.mock("@modules/user-service/services/customer/validator/CustomerDataValidator", () => ({
    CustomerDataValidator: {
        validateSelfOnboardCustomerRequestBody: jest.fn(():boolean => true),
        validateGetCustomerByEmailRequestBody: jest.fn(():boolean => true),
    }
}));

describe("CustomerSelfMiddlewares", ():void => {
    it("should define common middlewares", ():void  => {
        expect(CustomerSelfMiddlewares.common.idRouteMiddlewares).toHaveLength(1);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.POST);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);

    });

    it("should define create middlewares", async ():Promise<void> => {
        const [validationMiddleware] = CustomerSelfMiddlewares.create.onboardMiddlewares;

        const req = { body: {} } as any;
        const res = {} as any;
        const next = jest.fn();

        await validationMiddleware(req, res, next);

        expect(validate).toHaveBeenCalled();
    });

    it("should define create middlewares", async ():Promise<void> => {
        const [validationMiddleware] = CustomerSelfMiddlewares.fetch.fetchByIdMiddlewares;

        const req = { body: {} } as any;
        const res = {} as any;
        const next = jest.fn();

        await validationMiddleware(req, res, next);

        expect(validate).toHaveBeenCalled();
    });
});
