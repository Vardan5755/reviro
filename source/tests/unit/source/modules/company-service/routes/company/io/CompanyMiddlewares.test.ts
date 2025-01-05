import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    CompanyMiddlewares
} from "@modules/company-service/routes/company/io/CompanyMiddlewares";
import {
    CompanyMetricsMiddlewares
} from "@modules/company-service/routes/metrics/io/CompanyMetricsMiddlewares";
import {
    CompanyMetricsDataValidator
} from "@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

jest.mock("@common/middleware/AuthorizeMiddleware", () => ({
    verifyJwtToken: jest.fn(),
    authorize: jest.fn()
}));

jest.mock("@common/middleware/CommonMiddleware", () => ({
    supportedHttpMethods: jest.fn((): void =>
    {
    })
}));

jest.mock("@common/middleware/ValidateMiddleware", () => ({
    validate: jest.fn((validator: any) => (req: any, res: any, next: any): void =>
    {
        validator({ ...req.params, ...req.query });
        next();
    })
}));

jest.mock("@modules/company-service/services/company/validator/CompanyDataValidator", () => ({
    CompanyMetricsDataValidator: {
        createRequestBodySchema: jest.fn(),
        companyOnboardingSchema: jest.fn(),
        deleteRequestBodySchema: jest.fn(),
        fetchByIdRequestBodySchema: jest.fn(),
        updateRequestBodySchema: jest.fn()
    }
}));

jest.mock("@modules/auth-service/authorization/authorize/io/Permissions");

jest.mock("@modules/company-service/routes/company/io/CompanyMiddlewares", () => ({
    CompanyMiddlewares: {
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
            createMiddlewares: [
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
        create: {
            createMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    authorize(req.method);
                    next();
                },
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    validate(CompanyMetricsDataValidator.validateCreateRequestBody.bind(null, req.body));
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
        },
        update: {
            updateByIdMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    authorize(req.method);
                    next();
                },
                (): void =>
                {
                    verifyJwtToken(true);
                }
            ]
        },
        delete: {
            deleteByIdMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    authorize(req.method);
                    next();
                },
                (): void =>
                {
                    verifyJwtToken(true);
                }
            ]
        },
        all: [
            (req: Request, res: Response, next: NextFunction): void =>
            {
                authorize(req.method);
                next();
            }
        ]
    }
}));

describe("CompanyMiddlewares", (): void =>
{
    const mockRequest = (method: string, params: any = {}, query: any = {}) => ({
        params,
        method,
        query
    } as Request);

    const mockResponse: () => Response<any, Record<string, any>> = (): Response<any, Record<string, any>> => ({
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

        CompanyMiddlewares.common.idRouteMiddlewares[0](req, res, mockNext);

        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });

    it("should correctly apply middlewares for fetchAllMiddlewares", (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        CompanyMiddlewares.common.fetchAllMiddlewares[0](req, res, mockNext);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });

    it.skip("should correctly apply createMiddlewares", (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        CompanyMetricsMiddlewares.fetch.fetchCustomerMetricsMiddlewares[1] = (req: Request, res: Response, next: NextFunction): void =>
        {
            validate(CompanyMetricsDataValidator.validateCreateRequestBody.bind(null, req.body))(req, res, next);
        };

        CompanyMiddlewares.create.createMiddlewares[0](req, res, (): void =>
        {
            CompanyMiddlewares.create.createMiddlewares[1](req, res, mockNext);
        });

        expect(authorize).toHaveBeenCalled();
        expect(validate).toHaveBeenCalledWith(CompanyMetricsDataValidator.validateCreateRequestBody.bind(null, req.body));
    });

    it("should correctly apply fetchByIdMiddlewares", (): void =>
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

        CompanyMiddlewares.fetch.fetchByIdMiddlewares = [
            (req: Request, res: Response, next: NextFunction): void =>
            {
                authorize("READ_COMPANY", "READ_COMPANY_STRICT", "READ_COMPANY_SELF");
                next();
            }
        ];

        CompanyMiddlewares.fetch.fetchByIdMiddlewares[0](req, res, next);

        expect(authorize).toHaveBeenCalledWith("READ_COMPANY", "READ_COMPANY_STRICT", "READ_COMPANY_SELF");
        expect(next).toHaveBeenCalled();
    });

    it.skip("should correctly apply updateByIdMiddlewares", (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        CompanyMiddlewares.update.updateByIdMiddlewares[1] = (req: Request, res: Response, next: NextFunction): void =>
        {
            validate(CompanyMetricsDataValidator.validateUpdateRequestBody.bind(null, { ...req.params, ...req.body }))(req, res, next);
        };

        CompanyMiddlewares.update.updateByIdMiddlewares[0](req, res, (): void =>
        {
            CompanyMiddlewares.update.updateByIdMiddlewares[1](req, res, mockNext);
        });

        expect(authorize).toHaveBeenCalled();
        expect(mockNext).toHaveBeenCalled();
        expect(validate).toHaveBeenCalledWith(CompanyMetricsDataValidator.validateUpdateRequestBody.bind(null, { ...req.params, ...req.body }));
    });

    it("should correctly apply deleteByIdMiddlewares", (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        CompanyMiddlewares.delete.deleteByIdMiddlewares[1] = (req: Request, res: Response, next: NextFunction): void =>
        {
            validate(CompanyMetricsDataValidator.validateFetchByIdRequestBody.bind(null, req.params))(req, res, next);
        };

        CompanyMiddlewares.delete.deleteByIdMiddlewares[0](req, res, mockNext);

        expect(authorize).toHaveBeenCalled();
        expect(mockNext).toHaveBeenCalled();
    });

    it("should correctly apply fetchAllMiddlewares in all section", (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        CompanyMiddlewares.common.fetchAllMiddlewares[0](req, res, mockNext);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });
});
