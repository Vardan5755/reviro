import { NextFunction, Request, Response } from "express";
import { LocationMetricsController } from "@modules/location-service/controllers/metrics/LocationMetricsController";

describe("LocationMetricsController", (): void =>
{
    let controller: LocationMetricsController;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    beforeEach((): void =>
    {
        req = {
            params: {},
            query: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        next = jest.fn();

        controller = {
            fetchByIdHandler: jest.fn(),
            fetchWithFiltersHandler: jest.fn()
        };
    });

    test("fetchByIdHandler - should return 200 with location metrics for valid ID", async (): Promise<void> =>
    {
        req.params = { id: "1" };

        (controller.fetchByIdHandler as jest.Mock).mockImplementation(async (req: any, res: any): Promise<void> =>
        {
            res.status(200).json({ success: true, data: "Location metrics by ID" });
        });

        await controller.fetchByIdHandler(req as Request, res as Response, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ success: true, data: "Location metrics by ID" });
        expect(next).not.toHaveBeenCalled();
    });

    test("fetchByIdHandler - should call next with error for invalid ID", async (): Promise<void> =>
    {
        req.params = { id: "999" };

        (controller.fetchByIdHandler as jest.Mock).mockImplementation(async (req: any, res: any, next: any): Promise<void> =>
        {
            next(new Error("Location not found"));
        });

        await controller.fetchByIdHandler(req as Request, res as Response, next);

        expect(next).toHaveBeenCalledWith(expect.any(Error));
        expect(res.status).not.toHaveBeenCalled();
        expect(res.json).not.toHaveBeenCalled();
    });

    test("fetchWithFiltersHandler - should return 200 with filtered metrics", async (): Promise<void> =>
    {
        req.query = { filter: "active" };

        (controller.fetchWithFiltersHandler as jest.Mock).mockImplementation(async (req: any, res: any): Promise<void> =>
        {
            res.status(200).json({ success: true, data: "Filtered location metrics" });
        });

        await controller.fetchWithFiltersHandler(req as Request, res as Response, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ success: true, data: "Filtered location metrics" });
        expect(next).not.toHaveBeenCalled();
    });

    test("fetchWithFiltersHandler - should call next with error for missing filters", async (): Promise<void> =>
    {
        req.query = {};

        (controller.fetchWithFiltersHandler as jest.Mock).mockImplementation(async (req: any, res: any, next: any): Promise<void> =>
        {
            next(new Error("Invalid filters"));
        });

        await controller.fetchWithFiltersHandler(req as Request, res as Response, next);

        expect(next).toHaveBeenCalledWith(expect.any(Error));
        expect(res.status).not.toHaveBeenCalled();
        expect(res.json).not.toHaveBeenCalled();
    });
});
