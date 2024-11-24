import { NextFunction, Request, Response } from "express";
import { Controller } from "@common/controller/Controller";

describe("Controller Interface", (): void =>
{
    let mockController: Controller;
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockNextFunction: NextFunction;
    let mockJson: jest.Mock;
    let mockStatus: jest.Mock;

    beforeEach((): void =>
    {
        mockJson = jest.fn();
        mockStatus = jest.fn(() => ({
            json: mockJson
        }));

        mockRequest = {};
        mockResponse = {
            status: mockStatus
        };
        mockNextFunction = jest.fn();

        mockController = {
            createHandler: jest.fn(async (req: Request, res: Response): Promise<void> =>
            {
                res.status(201).json({ message: "Created" });
            }),
            updateHandler: jest.fn(async (req: Request, res: Response): Promise<void> =>
            {
                res.status(200).json({ message: "Updated" });
            }),
            deleteHandler: jest.fn(async (req: Request, res: Response): Promise<void> =>
            {
                res.status(204).json({ message: "Deleted" });
            }),
            fetchByIdHandler: jest.fn(async (req: Request, res: Response): Promise<void> =>
            {
                res.status(200).json({ message: "Fetched by ID" });
            }),
            fetchAllHandler: jest.fn(async (req: Request, res: Response): Promise<void> =>
            {
                res.status(200).json({ message: "Fetched All" });
            }),
            handleSuccessResponse: jest.fn((res: Response, outcome: {}, pagination: true, status: number): void =>
            {
                res.status(status).json(outcome);
            })
        };
    });

    it("should call createHandler and respond with status 201", async (): Promise<void> =>
    {
        await mockController.createHandler(mockRequest as Request, mockResponse as Response, mockNextFunction);
        expect(mockController.createHandler).toHaveBeenCalled();
        expect(mockStatus).toHaveBeenCalledWith(201);
        expect(mockJson).toHaveBeenCalledWith({ message: "Created" });
    });

    it("should call updateHandler and respond with status 200", async (): Promise<void> =>
    {
        await mockController.updateHandler(mockRequest as Request, mockResponse as Response, mockNextFunction);
        expect(mockController.updateHandler).toHaveBeenCalled();
        expect(mockStatus).toHaveBeenCalledWith(200);
        expect(mockJson).toHaveBeenCalledWith({ message: "Updated" });
    });

    it("should call deleteHandler and respond with status 204", async (): Promise<void> =>
    {
        await mockController.deleteHandler(mockRequest as Request, mockResponse as Response, mockNextFunction);
        expect(mockController.deleteHandler).toHaveBeenCalled();
        expect(mockStatus).toHaveBeenCalledWith(204);
        expect(mockJson).toHaveBeenCalledWith({ message: "Deleted" });
    });

    it("should call fetchByIdHandler and respond with status 200", async (): Promise<void> =>
    {
        await mockController.fetchByIdHandler(mockRequest as Request, mockResponse as Response, mockNextFunction);
        expect(mockController.fetchByIdHandler).toHaveBeenCalled();
        expect(mockStatus).toHaveBeenCalledWith(200);
        expect(mockJson).toHaveBeenCalledWith({ message: "Fetched by ID" });
    });

    it("should call fetchAllHandler and respond with status 200", async (): Promise<void> =>
    {
        await mockController.fetchAllHandler(mockRequest as Request, mockResponse as Response, mockNextFunction);
        expect(mockController.fetchAllHandler).toHaveBeenCalled();
        expect(mockStatus).toHaveBeenCalledWith(200);
        expect(mockJson).toHaveBeenCalledWith({ message: "Fetched All" });
    });

    it("should call handleSuccessResponse and respond with given outcome and status", (): void =>
    {
        const outcome = { success: true };
        const status: number = 202;
        const bool = true;
        mockController.handleSuccessResponse(mockResponse as Response, outcome, bool, status);
        expect(mockController.handleSuccessResponse).toHaveBeenCalledWith(
            mockResponse,
            outcome,
            bool,
            status
        );

        expect(mockStatus).toHaveBeenCalledWith(status);
        expect(mockJson).toHaveBeenCalledWith(outcome);
    });
});
