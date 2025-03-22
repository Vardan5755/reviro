import { ContractMiddlewares } from "@modules/user-service/routes/contract/io/ContractMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { CustomerPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ValidationTargets } from "@common/io/enum/ValidationTargets";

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

jest.mock("@modules/user-service/services/contract/validator/ContractDataValidator", () => ({
    ContractDataValidator: {
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateGetByIdRequestBody: jest.fn((): boolean => true),
        validateGetByEmailRequestBody: jest.fn((): boolean => true)
    }
}));

describe("ContractMiddlewares", (): void =>
{
    const req = { params: { id: "123" } } as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void =>
    {
        expect(ContractMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.POST);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> =>
    {
        const [validationMiddleware] = ContractMiddlewares.create.createMiddlewares;

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerPermissions.READ_CUSTOMER,
            CustomerPermissions.READ_CUSTOMER_STRICT,
            CustomerPermissions.READ_CUSTOMER_SELF
        );

        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> =>
    {
        const [validationMiddleware] = ContractMiddlewares.fetch.fetchByIdMiddlewares;

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerPermissions.READ_CUSTOMER,
            CustomerPermissions.READ_CUSTOMER_STRICT,
            CustomerPermissions.READ_CUSTOMER_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define fetch by email middlewares", async (): Promise<void> =>
    {
        const [validationMiddleware] = ContractMiddlewares.fetch.fetchByEmailMiddlewares;

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerPermissions.READ_CUSTOMER,
            CustomerPermissions.READ_CUSTOMER_STRICT,
            CustomerPermissions.READ_CUSTOMER_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void =>
    {
        expect(ContractMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            CustomerPermissions.READ_CUSTOMER,
            CustomerPermissions.READ_CUSTOMER_STRICT,
            CustomerPermissions.READ_CUSTOMER_SELF
        );
    });
});
