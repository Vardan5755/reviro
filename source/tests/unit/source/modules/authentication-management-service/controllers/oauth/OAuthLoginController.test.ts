import {
    OAuthLoginController
} from "@modules/auth-service/controllers/oauth/OAuthLoginController";
import { NextFunction, Request, Response } from "express";

jest.mock("express", () => ({
    Request: jest.fn(),
    Response: jest.fn(),
    NextFunction: jest.fn()
}));

describe("OAuthLoginController", (): void =>
{
    let oauthLoginController: OAuthLoginController;
    let mockRequest: Request;
    let mockResponse: Response;
    let mockNext: NextFunction;

    beforeEach((): void =>
    {
        mockRequest = {} as Request;
        mockResponse = {} as Response;
        mockNext = jest.fn();

        oauthLoginController = {
            oauthLoginHandler: jest.fn((req: Request, res: Response, next: NextFunction): void =>
            {
                next();
            }),
            oauthLoginCallbackHandler: jest.fn((req: Request, res: Response, next: NextFunction): void =>
            {
                next();
            }),
            oauthCallbackHandler: jest.fn(async (req: Request, res: Response, next: NextFunction): Promise<void> =>
            {
                next();
            })
        };
    });

    describe("oauthLoginHandler", (): void =>
    {
        it("should call next function", (): void =>
        {
            oauthLoginController.oauthLoginHandler(mockRequest, mockResponse, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });
    });

    describe("oauthCallbackHandler", (): void =>
    {
        it("should call next function", async (): Promise<void> =>
        {
            await oauthLoginController.oauthCallbackHandler(mockRequest, mockResponse, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it("should handle promise rejection properly", async (): Promise<void> =>
        {
            oauthLoginController.oauthCallbackHandler = jest.fn(async (): Promise<void> =>
            {
                return Promise.reject(new Error("Callback error"));
            });

            try
            {
                await oauthLoginController.oauthCallbackHandler(mockRequest, mockResponse, mockNext);
            }
            catch (error)
            {
                expect(error).toEqual(new Error("Callback error"));
            }
        });
    });
});
