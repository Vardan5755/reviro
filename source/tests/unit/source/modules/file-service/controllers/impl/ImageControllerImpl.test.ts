import { InstantiationError } from "@errors/InstantiationError";
import { ImageControllerImpl } from "@modules/file-service/controllers/impl/ImageControllerImpl";
import { ImageServiceImpl } from "@modules/file-service/services/impl/ImageServiceImpl";
import { IImageUploadResponse } from "@modules/file-service/services/io/IImage";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { ImageController } from "@modules/file-service/controllers/ImageController";
import { ServiceResponse } from "@utils/response/ServiceResponse";

jest.mock("@modules/file-service/services/impl/ImageServiceImpl");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    upload: jest.fn()
};

const mockReq = { body: {}, params: {}, query: {} } as unknown as Request;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

describe("ImageControllerImpl", () =>
{
    let controller: ImageControllerImpl;

    beforeEach(() =>
    {
        (ImageServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);

        controller = ImageControllerImpl.getInstance() as ImageControllerImpl;
    });

    describe("handleSuccessResponse", () =>
    {
        it("should handle response without pagination", () =>
        {
            const mockOutcome = { message: "Success" };

            const mockServiceResponse = {
                setStatus: jest.fn().mockReturnThis(),
                setOutcome: jest.fn().mockReturnThis(),
                send: jest.fn()
            };
            (ServiceResponse as jest.Mock).mockReturnValue(mockServiceResponse);

            controller.handleSuccessResponse(mockRes, mockOutcome);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(mockOutcome);
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should handle response with pagination", () =>
        {
            const mockOutcome = { data: [
                "item1",
                "item2"
            ], pages: 2 };

            const mockServiceResponse = {
                setStatus: jest.fn().mockReturnThis(),
                setOutcome: jest.fn().mockReturnThis(),
                send: jest.fn()
            };
            (ServiceResponse as jest.Mock).mockReturnValue(mockServiceResponse);

            controller.handleSuccessResponse(mockRes, mockOutcome, true);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_OK);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(mockOutcome.data, mockOutcome.pages);
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it("should set custom status code", () =>
        {
            const mockOutcome = { message: "Success" };

            const mockServiceResponse = {
                setStatus: jest.fn().mockReturnThis(),
                setOutcome: jest.fn().mockReturnThis(),
                send: jest.fn()
            };
            (ServiceResponse as jest.Mock).mockReturnValue(mockServiceResponse);

            const customStatus: number = HttpStatuses.HTTP_STATUS_CREATED;
            controller.handleSuccessResponse(mockRes, mockOutcome, false, customStatus);

            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(customStatus);
        });
    });

    describe("constructor", () =>
    {
        it("should throw an error if not using singleton pattern", () =>
        {
            expect(() => new ImageControllerImpl(mockService, () =>
            {})).toThrow(InstantiationError);
        });

        it("should create an instance with the singleton pattern", () =>
        {
            const controller: ImageController = ImageControllerImpl.getInstance();
            expect(controller).toBeInstanceOf(ImageControllerImpl);
        });
    });

    describe("uploadHandler", () =>
    {
        it("should handle image upload successfully", async () =>
        {
            const mockImageResponse: IImageUploadResponse = { path: "https://example.com/image.jpg" };
            mockService.upload = jest.fn().mockResolvedValue(mockImageResponse);

            jest.spyOn(ImageControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(201);
                });

            const controller: ImageController = ImageControllerImpl.getInstance();
            await controller.uploadHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.upload).toHaveBeenCalled();
            expect(mockRes.status).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
        });

        it("should handle error during image upload", async () =>
        {
            const mockError = new Error("Upload failed");
            mockService.upload = jest.fn().mockRejectedValue(mockError);

            const controller: ImageController = ImageControllerImpl.getInstance();
            await controller.uploadHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.upload).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(mockError);
        });
    });
});
