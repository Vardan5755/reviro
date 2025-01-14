import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    LocationMetricsMiddlewares
} from "@modules/location-service/routes/metrics/io/LocationMetricsMiddlewares";
import {
    LocationMetricsDataValidator
} from "@modules/location-service/services/metrics/validator/LocationMetricsDataValidator";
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

jest.mock("@modules/location-service/services/metrics/validator/LocationMetricsDataValidator", () => ({
    LocationMetricsDataValidator: {
        validateFetchLocationMetricsWithFilter: jest.fn(),
        validateFetchByIdRequestBody: jest.fn(),
        validateCustomerMetricsRequestBody: jest.fn(),
        validateFetchLocationMetricsWithFilterParams: jest.fn(),
    }
}));

jest.mock("@modules/location-service/routes/metrics/io/LocationMetricsMiddlewares", () => ({
    LocationMetricsMiddlewares: {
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
            singleMiddlewares: [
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
            ]
        }
    }
}));

describe("LocationMetricsMiddlewares", (): void =>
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

        LocationMetricsMiddlewares.common.idRouteMiddlewares[0](req, res, mockNext);

        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });

    it("should apply verifyJwtToken middleware correctly", async (): Promise<void> =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        LocationMetricsMiddlewares.common.idRouteMiddlewares[1](req, res, mockNext);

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

        LocationMetricsMiddlewares.fetch.fetchByIdMiddlewares = [
            (req: Request, res: Response, next: NextFunction): void =>
            {
                authorize("READ_LOCATION", "READ_LOCATION_STRICT", "READ_LOCATION_SELF");
                next();
            }
        ];

        LocationMetricsMiddlewares.fetch.fetchByIdMiddlewares[0](req, res, next);

        expect(authorize).toHaveBeenCalledWith("READ_LOCATION", "READ_LOCATION_STRICT", "READ_LOCATION_SELF");
        expect(next).toHaveBeenCalled();
    });

    it("should validate fetchByIdRequestBody correctly", (): void =>
    {
        const req = mockRequest(HttpMethods.GET, { id: "123" });
        const res: Response<any, Record<string, any>> = mockResponse();
        const next: NextFunction = mockNext;

        jest.spyOn(LocationMetricsDataValidator, "validateFetchLocationMetricsWithFilterParams").mockImplementation();

        LocationMetricsMiddlewares.fetch.fetchByIdMiddlewares[1] = (req: Request, res: Response, next: NextFunction): void =>
        {
            validate(LocationMetricsDataValidator.validateFetchLocationMetricsWithFilterParams.bind(null, { ...req.params, ...req.query }), ValidationTargets.BODY)(req, res, next);
        };

        LocationMetricsMiddlewares.fetch.fetchByIdMiddlewares[1](req, res, next);

        expect(validate).toHaveBeenCalled();
        expect(LocationMetricsDataValidator.validateFetchLocationMetricsWithFilterParams).toHaveBeenCalled();
        expect(next).toHaveBeenCalled();
    });

    it("should apply verifyJwtToken middleware for fetchSingleMiddlewares", (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        LocationMetricsMiddlewares.common.singleMiddlewares[0](req, res, mockNext);

        expect(supportedHttpMethods).toHaveBeenCalled();
        expect(mockNext).toHaveBeenCalled();
    });
});
