import { ServiceResponse } from "@utils/response/ServiceResponse";
import { Response } from "express";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

describe("ServiceResponse", (): void =>
{
    let mockResponse: Response;
    let serviceResponse: ServiceResponse;
    let warnMock: jest.Mock;

    beforeEach((): void =>
    {
        warnMock = require("@utils/logger/Log").createLogger().warn;
        mockResponse = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        } as unknown as Response;

        serviceResponse = new ServiceResponse(mockResponse);
    });

    it("should initialize with default values", (): void =>
    {
        expect(serviceResponse).toBeInstanceOf(ServiceResponse);
        expect(serviceResponse["_status"]).toBe(200);
        expect(serviceResponse["_outcome"]).toBeNull();
        expect(serviceResponse["_success"]).toBe(true);
        expect(serviceResponse["_errors"]).toEqual([]);
    });

    it("should set the status correctly using setStatus", (): void =>
    {
        serviceResponse.setStatus(400);
        expect(serviceResponse["_status"]).toBe(400);
    });

    it("should set the outcome correctly using setOutcome", (): void =>
    {
        serviceResponse.setOutcome({ message: "Test" });
        expect(serviceResponse["_outcome"]).toEqual({ message: "Test" });
    });

    it("should set errors when provided using setOutcome", (): void =>
    {
        const errors: { code: string; message: string }[] = [
            {
                code: "error1",
                message: "Something went wrong"
            }
        ];
        serviceResponse.setOutcome(
            { message: "Test" },
            {
                current: 1,
                hasNext: true,
                hasPrev: false,
                next: 1,
                prev: 0,
                total_pages: 3,
                total_items: 10
            },
            errors
        );
        expect(serviceResponse["_errors"]).toEqual(errors);
    });

    it("should send response with success status and no errors", (): void =>
    {
        serviceResponse.setOutcome({ message: "Success" }).send();
        expect(mockResponse.status).toHaveBeenCalledWith(200);
        expect(mockResponse.json).toHaveBeenCalledWith({
            success: true,
            data: { message: "Success" }
        });
    });

    it("should send response with errors if present", (): void =>
    {
        const errors: { code: string; message: string }[] = [
            {
                code: "error1",
                message: "Something went wrong"
            }
        ];
        serviceResponse.setOutcome(
            { message: "Test" },
            {
                current: 1,
                hasNext: true,
                hasPrev: false,
                next: 1,
                prev: 0,
                total_pages: 3,
                total_items: 10
            },
            errors
        ).send();

        expect(mockResponse.status).toHaveBeenCalledWith(200);
        expect(mockResponse.json).toHaveBeenCalledWith({
            success: true,
            errors,
            data: { message: "Test" },
            pages: {
                current: 1,
                hasNext: true,
                hasPrev: false,
                next: 1,
                prev: 0,
                total_pages: 3,
                total_items: 10
            }
        });
    });

    it("should clear internal state after sending response", (): void =>
    {
        serviceResponse.setOutcome({ message: "Test" }).send();
        expect(serviceResponse["_originalResponse"]).toBeNull();
        expect(serviceResponse["_outcome"]).toBeNull();
        expect(serviceResponse["_errors"]).toEqual([]);
    });

    it("should log a warning if send is called after response is already sent", async (): Promise<void> =>
    {
        serviceResponse.setOutcome({ message: "Test" }).send();

        serviceResponse["_originalResponse"] = null;

        serviceResponse.send();

        expect(warnMock).toHaveBeenCalledWith("ServiceResponse already closed, response has been sent.");
    });

    it("should allow chaining methods", (): void =>
    {
        const response: ServiceResponse = serviceResponse.setStatus(404).setOutcome({ error: "Not Found" }).send();
        expect(response).toBe(serviceResponse);
    });
});
