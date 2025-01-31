import { CompanyMetricsMiddlewares } from "@modules/company-service/routes/metrics/io/CompanyMetricsMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { CompanyPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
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

jest.mock("@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator", () => ({
    CompanyMetricsDataValidator: {
        validateUpdateRequestBody: jest.fn(():boolean => true),
        validateFetchByIdRequestBody: jest.fn(():boolean => true),
        validateCustomerMetricsRequestParams: jest.fn(():boolean => true),
        validateCustomerMetricsRequestQuery: jest.fn(():boolean => true),
        outputValidate: jest.fn(():boolean => true),
        outputCustomerMetricsValidate: jest.fn(():boolean => true),
        validateFetchCompanyMetricsWithFilterQuery: jest.fn(():boolean => true),
        validateFetchCompanyMetricsWithFilterParams: jest.fn(():boolean => true),
    }
}));

describe("CompanyMetricsMiddlewares", ():void => {
    it("should define common middlewares", ():void  => {
        expect(CompanyMetricsMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(verifyJwtToken).toHaveBeenCalled();
    });


    it("should define fetchByIdMiddlewares middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware,validationParamsMiddleware] = CompanyMetricsMiddlewares.fetch.fetchByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CompanyPermissions.READ_COMPANY,
            CompanyPermissions.READ_COMPANY_STRICT,
            CompanyPermissions.READ_COMPANY_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.QUERY
        );
    });

    it("should define fetchSingleMiddlewares middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware] = CompanyMetricsMiddlewares.fetch.fetchSingleMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CompanyPermissions.READ_COMPANY,
            CompanyPermissions.READ_COMPANY_STRICT,
            CompanyPermissions.READ_COMPANY_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define fetchCustomerMetricsMiddlewares middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware,validationParamsMiddleware] = CompanyMetricsMiddlewares.fetch.fetchCustomerMetricsMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CompanyPermissions.READ_COMPANY,
            CompanyPermissions.READ_COMPANY_STRICT,
            CompanyPermissions.READ_COMPANY_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.QUERY
        );
    });
});
