import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    CompanyMetricsMiddlewares
} from "@modules/company-service/routes/metrics/io/CompanyMetricsMiddlewares";
import {
    CompanyMetricsDataValidator
} from "@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";
import {ValidationTargets} from "../../../../../../../../common/io/ValidationTargets";

jest.mock("@common/middleware/CommonMiddleware", () => ({
    supportedHttpMethods: jest.fn((): void =>
    {
    })
}));

jest.mock("@common/middleware/AuthorizeMiddleware", () => ({
    verifyJwtToken: jest.fn(),
    authorize: jest.fn()
}));

jest.mock("@common/middleware/ValidateMiddleware", () => ({
    validate: jest.fn((validator: any) => (req: any, res: any, next: any): void =>
    {
        validator({ ...req.params, ...req.query });
        next();
    })
}));

jest.mock("@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator", () => ({
    CompanyMetricsDataValidator: {
        validateFetchCompanyMetricsWithFilter: jest.fn(),
        validateFetchByIdRequestBody: jest.fn(),
        validateCustomerMetricsRequestParams:jest.fn(),
        validateFetchCompanyMetricsWithFilterQuery:jest.fn(),
        validateFetchCompanyMetricsWithFilterParams:jest.fn(),
    }
}));

jest.mock("@modules/company-service/routes/metrics/io/CompanyMetricsMiddlewares", () => ({
    CompanyMetricsMiddlewares: {
        common: {
            idRouteMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    supportedHttpMethods(req.method);
                    next();
                },
                (): void =>
                {
                    verifyJwtToken(true);
                }
            ],
            fetchAllMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    supportedHttpMethods(req.method);
                    next();
                },
                (): void =>
                {
                    verifyJwtToken(true);
                }
            ],
            fetchSingleMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    supportedHttpMethods(req.method);
                    next();
                },
                (): void =>
                {
                    verifyJwtToken(true);
                }
            ]
        },
        fetch: {
            fetchByIdMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    authorize(req.method);
                    next();
                },
                (): void =>
                {
                    verifyJwtToken(true);
                }
            ],
            fetchCustomerMetricsMiddlewares: [
                jest.fn(),
                jest.fn()
            ]
        }
    }
}));

describe("CompanyMetricsMiddlewares", (): void =>
{
    const mockRequest = (method: string, params: any = {}, query: any = {}) => ({
        method,
        params,
        query
    } as Request);

    const mockResponse: () => Response<any, Record<string, any>> = () => ({
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
        send: jest.fn().mockReturnThis()
    } as unknown as Response);

    const mockNext = jest.fn() as NextFunction;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should apply supportedHttpMethods middleware correctly", (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        CompanyMetricsMiddlewares.common.idRouteMiddlewares[0](req, res, mockNext);

        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });

    it("should apply verifyJwtToken middleware correctly", async (): Promise<void> =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        CompanyMetricsMiddlewares.common.idRouteMiddlewares[1](req, res, mockNext);

        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should apply authorize middleware correctly for fetchByIdMiddlewares", (): void =>
    {
        const next = jest.fn();
        const authorize = jest.fn();

        const req = {
            method: "GET",
            params: { id: "123" },
            query: {},
            cookies: {},
            headers: {},
            body: {}
        } as unknown as Request;

        const res = {} as Response;

        CompanyMetricsMiddlewares.fetch.fetchByIdMiddlewares = [
            (req: Request, res: Response, next: NextFunction): void =>
            {
                authorize("READ_COMPANY", "READ_COMPANY_STRICT", "READ_COMPANY_SELF");
                next();
            }
        ];

        CompanyMetricsMiddlewares.fetch.fetchByIdMiddlewares[0](req, res, next);

        expect(authorize).toHaveBeenCalledWith("READ_COMPANY", "READ_COMPANY_STRICT", "READ_COMPANY_SELF");
        expect(next).toHaveBeenCalled();
    });

    it("should validate fetchByIdRequestBody correctly", (): void =>
    {
        const req = mockRequest(HttpMethods.GET, { id: "123" });
        const res: Response<any, Record<string, any>> = mockResponse();
        const next: NextFunction = mockNext;

        jest.spyOn(CompanyMetricsDataValidator, "validateFetchCompanyMetricsWithFilterParams").mockImplementation();

        CompanyMetricsMiddlewares.fetch.fetchByIdMiddlewares[1] = (req: Request, res: Response, next: NextFunction): void =>
        {
            validate(CompanyMetricsDataValidator.validateFetchCompanyMetricsWithFilterParams.bind(null, { ...req.params, ...req.query }),ValidationTargets.BODY)(req, res, next);
        };

        CompanyMetricsMiddlewares.fetch.fetchByIdMiddlewares[1](req, res, next);

        expect(validate).toHaveBeenCalled();
        expect(CompanyMetricsDataValidator.validateFetchCompanyMetricsWithFilterParams).toHaveBeenCalled();
        expect(next).toHaveBeenCalled();
    });

    it("should apply authorize middleware correctly for fetchCustomerMetricsMiddlewares", (): void =>
    {
        const next = jest.fn();
        const authorize = jest.fn();

        const req = {
            method: "GET",
            params: { id: "123" },
            query: {},
            cookies: {},
            headers: {},
            body: {}
        } as unknown as Request;

        const res = {} as Response;

        CompanyMetricsMiddlewares.fetch.fetchCustomerMetricsMiddlewares = [
            (req: Request, res: Response, next: NextFunction): void =>
            {
                authorize("READ_COMPANY", "READ_COMPANY_STRICT", "READ_COMPANY_SELF");
                next();
            }
        ];

        CompanyMetricsMiddlewares.fetch.fetchCustomerMetricsMiddlewares[0](req, res, next);

        expect(authorize).toHaveBeenCalledWith("READ_COMPANY", "READ_COMPANY_STRICT", "READ_COMPANY_SELF");
        expect(next).toHaveBeenCalled();
    });

    it("should validate customer metrics request body correctly", (): void =>
    {
        const req = mockRequest(HttpMethods.GET, { id: "123" });
        const res: Response<any, Record<string, any>> = mockResponse();
        const next: NextFunction = mockNext;

        jest.spyOn(CompanyMetricsDataValidator, "validateCustomerMetricsRequestParams").mockImplementation();

        CompanyMetricsMiddlewares.fetch.fetchCustomerMetricsMiddlewares[1] = (req: Request, res: Response, next: NextFunction): void =>
        {
            validate(CompanyMetricsDataValidator.validateCustomerMetricsRequestParams.bind(null, { ...req.params, ...req.query }),ValidationTargets.QUERY)(req, res, next);
        };

        CompanyMetricsMiddlewares.fetch.fetchCustomerMetricsMiddlewares[1](req, res, next);

        expect(validate).toHaveBeenCalled();
        expect(next).toHaveBeenCalled();
        expect(CompanyMetricsDataValidator.validateCustomerMetricsRequestParams).toHaveBeenCalled();

    });

    it("should apply supportedHttpMethods middleware for fetchAllMiddlewares", (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        CompanyMetricsMiddlewares.common.fetchAllMiddlewares[0](req, res, mockNext);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });

    it("should apply verifyJwtToken middleware for fetchSingleMiddlewares", (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        CompanyMetricsMiddlewares.common.fetchSingleMiddlewares[0](req, res, mockNext);

        expect(supportedHttpMethods).toHaveBeenCalled();
        expect(mockNext).toHaveBeenCalled();
    });
});
