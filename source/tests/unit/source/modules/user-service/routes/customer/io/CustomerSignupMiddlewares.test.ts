import {CustomerSignupMiddlewares} from "@modules/user-service/routes/customer/io/CustomerSignupMiddlewares";
import {supportedHttpMethods} from "@common/middleware/CommonMiddleware";
import {validate} from "@common/middleware/ValidateMiddleware";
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

jest.mock("@modules/user-service/services/customer/validator/CustomerDataValidator", () => ({
    CustomerDataValidator: {
        validateSignupCustomerRequestBody: jest.fn((): boolean => true),
    }
}));

describe("CustomerSignupMiddlewares", (): void => {
    const req = {body: {}} as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void => {
        expect(CustomerSignupMiddlewares.common.signupMiddlewares).toHaveLength(1);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.POST);
    });

    it("should define create middlewares", async (): Promise<void> => {
        const [validationMiddleware] = CustomerSignupMiddlewares.create.signupMiddlewares;

        await validationMiddleware(req, res, next);

        expect(validate).toHaveBeenCalled();
    });
});
