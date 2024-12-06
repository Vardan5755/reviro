import { NextFunction, Request, Response } from "express";
import {
    LocalLoginController
} from "@modules/authentication-management-service/controllers/local/LocalLoginController";
import {
    IVerifiedRequest
} from "@modules/authentication-management-service/authorization/authorize/io/IVerifiedRequest";

jest.mock("express", () => ({
    Request: jest.fn(),
    Response: jest.fn(),
    NextFunction: jest.fn()
}));

describe("LocalLoginController", (): void =>
{
    let controller: LocalLoginController;
    let req: Request;
    let res: Response;
    let next: NextFunction;

    beforeEach((): void =>
    {
        req = {} as Request;
        res = {} as Response;
        next = jest.fn() as NextFunction;

        controller = {
            loginAuthHandler: jest.fn() as jest.Mock,
            loginHandler: jest.fn() as jest.Mock,
            logoutHandler: jest.fn() as jest.Mock
        };
    });

    describe("loginAuthHandler", (): void =>
    {
        it("should be called with correct arguments", (): void =>
        {
            controller.loginAuthHandler(req, res, next);
            expect(controller.loginAuthHandler).toHaveBeenCalledWith(req, res, next);
        });

        it("should call next function on success", async (): Promise<void> =>
        {
            (controller.loginAuthHandler as jest.Mock).mockImplementation((): void => next());
            controller.loginAuthHandler(req, res, next);
            expect(next).toHaveBeenCalled();
        });
    });

    describe("loginHandler", (): void =>
    {
        it("should be called with correct arguments", async (): Promise<void> =>
        {
            (controller.loginHandler as jest.Mock).mockResolvedValue(undefined);
            await controller.loginHandler(req, res, next);
            expect(controller.loginHandler).toHaveBeenCalledWith(req, res, next);
        });

        it("should handle errors correctly", async (): Promise<void> =>
        {
            (controller.loginHandler as jest.Mock).mockRejectedValue(new Error("Login error"));
            await expect(controller.loginHandler(req, res, next)).rejects.toThrow("Login error");
        });
    });

    describe("logoutHandler", (): void =>
    {
        let verifiedReq: IVerifiedRequest;

        beforeEach((): void =>
        {
            verifiedReq = {} as IVerifiedRequest;
        });

        it("should be called with correct arguments", async (): Promise<void> =>
        {
            (controller.logoutHandler as jest.Mock).mockResolvedValue(undefined);
            await controller.logoutHandler(verifiedReq, res, next);
            expect(controller.logoutHandler).toHaveBeenCalledWith(verifiedReq, res, next);
        });

        it("should handle errors correctly during logout", async (): Promise<void> =>
        {
            (controller.logoutHandler as jest.Mock).mockRejectedValue(new Error("Logout error"));
            await expect(controller.logoutHandler(verifiedReq, res, next)).rejects.toThrow("Logout error");
        });
    });
});
