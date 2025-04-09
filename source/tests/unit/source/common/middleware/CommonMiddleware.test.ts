import {
    error404Handler,
    errorPageHandler,
    supportedHttpMethods
} from '@common/middleware/CommonMiddleware';
import Config from '@config/system-config/Config';
import { IAppConfig } from '@config/system-config/io/IAppConfig';
import { CustomError } from '@errors/CustomError';
import { HttpError } from '@errors/HttpError';
import { NextFunction, Request, Response } from 'express';

class TestCustomError extends CustomError
{
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("TestCustomError");
        this.code = code;
        this.message = message || "Default error message";
        this.name = this.constructor.name;
        this.fields = fields;
        this.info = info;
        this.data = data;
    }
}

jest.mock("@config/system-config/Config");

describe("Middleware Tests", (): void =>
{
    let req: Request;
    let res: Response;
    let next: NextFunction;

    beforeEach((): void =>
    {
        req = { path: "/test" } as unknown as Request;
        res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
        next = jest.fn();

        Config.getInstance = jest.fn().mockReturnValue({
            appConfig: {
                name: "TestAppName"
            }
        });
    });

    describe("error404Handler", (): void =>
    {
        it("should forward a HttpError with 404 status", (): void =>
        {
            error404Handler(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_FOUND, "page for '/test' not found")
            );
        });
    });

    describe("errorPageHandler", (): void =>
    {
        it("should handle ETIMEDOUT error and forward a ServerError", (): void =>
        {
            const appConfig: IAppConfig = Config.getInstance().appConfig;
            appConfig.name = "TestAppName";

            const error = new TestCustomError("ETIMEDOUT", "Timeout error");
            error.stack = "Test stack trace";

            errorPageHandler(error, req, res, next);

            expect(res.status).toHaveBeenCalledWith(504);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                errors: [
                    {
                        code: "REQUEST_TIMEOUT",
                        name: "ServerError",
                        forwarded: ["TestAppName"],
                        service: "TestAppName",
                        message: "Internal server request timeout",
                        stack: expect.arrayContaining([expect.stringContaining("ServerError: Internal server request timeout")])
                    }
                ]
            });
        });

        it("should include forwarded information if present", (): void =>
        {
            const error = new TestCustomError("CUSTOM_ERROR", "Custom error message");
            error["forwarded"] = ["CustomForwarded"];

            errorPageHandler(error, req as Request, res, next);

            expect(res.status).toHaveBeenCalledWith(500);

            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
                errors: expect.arrayContaining([
                    expect.objectContaining({
                        code: "CUSTOM_ERROR",
                        message: "Custom error message",
                        forwarded: expect.arrayContaining([
                            "TestAppName",
                            "CustomForwarded"
                        ])
                    })
                ])
            }));
        });

        it("should handle custom error and respond with proper error format", (): void =>
        {
            const error = new TestCustomError("CUSTOM_ERROR", "Custom error message");
            errorPageHandler(error, req as Request, res, next);

            expect(res.status).toHaveBeenCalledWith(500);

            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
                errors: expect.arrayContaining([
                    expect.objectContaining({
                        code: "CUSTOM_ERROR",
                        message: "Custom error message",
                        name: "TestCustomError",
                        service: "TestAppName"
                    })
                ])
            }));
        });

        it("should include error data if present", (): void =>
        {
            const error = new TestCustomError("CUSTOM_ERROR", "Custom error with data");
            error["data"] = { additionalInfo: "extra" };
            errorPageHandler(error, req as Request, res as Response, next);

            expect(res.json).toHaveBeenCalledWith({
                success: false,
                errors: [
                    {
                        code: "CUSTOM_ERROR",
                        name: "TestCustomError",
                        forwarded: ["TestAppName"],
                        service: "TestAppName",
                        message: "Custom error with data",
                        stack: expect.arrayContaining([
                            expect.stringMatching("TestCustomError: Custom error with data"),
                            expect.stringMatching(/at /)
                        ])
                    }
                ],
                data: { additionalInfo: "extra" }
            });
        });
    });

    describe("supportedHttpMethods", (): void =>
    {
        const middleware = supportedHttpMethods("GET", "POST");

        it("should call next if the HTTP method is supported", (): void =>
        {
            req.method = "GET";
            middleware(req as Request, res as Response, next);
            expect(next).toHaveBeenCalled();
        });

        it("should forward a HttpError if the HTTP method is not supported", (): void =>
        {
            req.method = "PUT";
            middleware(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(
                new HttpError(HttpError.NOT_SUPPORTED_METHOD, "Endpoint does not support http 'PUT' method.")
            );
        });
    });
});
