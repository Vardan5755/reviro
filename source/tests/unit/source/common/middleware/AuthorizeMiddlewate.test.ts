import { authorize } from "@common/middleware/AuthorizeMiddleware";
import { NextFunction, Response } from "express";
import { ServerError } from "@errors/ServerError";
import { Authorize } from "@modules/authentication-management-service/authorization/authorize/Authorize";
import { IUser } from "@modules/user-management-service/services/io/IUser";
import {
    IVerifiedRequest
} from "@modules/authentication-management-service/authorization/authorize/io/IVerifiedRequest";

jest.mock("@modules/authentication-management-service/authorization/authorize/Authorize");

describe("authorize middleware", (): void =>
{
    let req: IVerifiedRequest;
    let res: Response;
    let next: NextFunction;

    beforeEach((): void =>
    {
        next = jest.fn();

        res = {
            status: jest.fn().mockReturnThis(),
            send: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
            sendStatus: jest.fn().mockReturnThis()
        } as unknown as Response;

        req = {
            service_data: {
                verified_user: {
                    user_id: "user-id",
                    google_id: "google-id",
                    first_name: "John",
                    last_name: "Doe",
                    email: "john.doe@example.com",
                    created_at: Date.now(),
                    updated_at: Date.now()
                } as IUser
            },
            cookies: {},
            signedCookies: {},
            get: jest.fn().mockReturnValue("value"),
            header: jest.fn().mockReturnValue("some-header"),
            accepts: jest.fn().mockReturnValue(true),
            acceptsCharsets: jest.fn().mockReturnValue("utf-8"),
            acceptsEncodings: jest.fn().mockReturnValue("gzip")
        } as unknown as IVerifiedRequest;
    });

    it("should call next when the user has the necessary permissions (needAny)", async (): Promise<void> =>
    {
        const mockAuthorize = jest.fn().mockReturnValue({
            authorized: true
        });
        (Authorize.authorize as jest.Mock) = mockAuthorize;

        await authorize("PERMISSION_A")(req, res, next);

        expect(mockAuthorize).toHaveBeenCalledWith(
            { needAny: ["PERMISSION_A"], needAll: [] },
            req.service_data.verified_user
        );
        expect(next).toHaveBeenCalled();
    });

    it("should call next when the user has all the necessary permissions (needAll and needAny)", async (): Promise<void> =>
    {
        const mockAuthorize = jest.fn().mockReturnValue({
            authorized: true
        });
        (Authorize.authorize as jest.Mock) = mockAuthorize;

        await authorize(["PERMISSION_A"], "PERMISSION_B")(req, res, next);

        expect(mockAuthorize).toHaveBeenCalledWith(
            { needAny: ["PERMISSION_B"], needAll: ["PERMISSION_A"] },
            req.service_data.verified_user
        );
        expect(next).toHaveBeenCalled();
    });

    it("should throw error when there are no permissions (empty needAll and needAny)", async (): Promise<void> =>
    {
        const middleware = authorize();

        try
        {
            await middleware(req, res, next);
        }
        catch (error)
        {
            expect(error.message).toBe("Can not request authorization status with empty access levels");
        }
    });

    it("should call next with an error if user is missing in the request", async (): Promise<void> =>
    {
        req.service_data = {};

        await authorize("PERMISSION_A")(req, res, next);

        expect(next).toHaveBeenCalledWith(
            new ServerError(ServerError.INTERNAL, "Error while checking permissions: Cannot get user permissions.")
        );
    });

    it("should call next with an error if authorization fails", async (): Promise<void> =>
    {
        const mockAuthorize = jest.fn().mockImplementation((): never =>
        {
            throw new Error("Authorization failed");
        });
        (Authorize.authorize as jest.Mock) = mockAuthorize;

        await authorize("PERMISSION_A")(req, res, next);

        expect(next).toHaveBeenCalledWith(new Error("Authorization failed"));
    });
});
