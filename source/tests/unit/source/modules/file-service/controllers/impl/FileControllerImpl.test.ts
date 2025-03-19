import { InstantiationError } from "@errors/InstantiationError";
import { FileControllerImpl } from "@modules/file-service/controllers/impl/FileControllerImpl";
import { FileServiceImpl } from "@modules/file-service/services/impl/FileServiceImpl";
import { IFileUploadResponse } from "@modules/file-service/services/io/IFile";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import { FileController } from "@modules/file-service/controllers/FileController";
import { ServiceResponse } from "@utils/response/ServiceResponse";

jest.mock("@modules/file-service/services/impl/FileServiceImpl");
jest.mock("@utils/response/ServiceResponse");

const mockService = {
    upload: jest.fn(),
    uploadMultiple: jest.fn()
};

const mockReq = { body: {}, params: {}, query: {} } as unknown as Request;
const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

describe("ImageControllerImpl", (): void =>
{
    let controller: FileControllerImpl;

    beforeEach((): void =>
    {
        (FileServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);

        controller = FileControllerImpl.getInstance() as FileControllerImpl;
    });

    describe("handleSuccessResponse", (): void =>
    {
        it("should handle response without pagination", (): void =>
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

        it("should handle response with pagination", (): void =>
        {
            const mockOutcome = {
                data: [
                    "item1",
                    "item2"
                ], pages: 2
            };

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

        it("should set custom status code", (): void =>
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

    describe("constructor", (): void =>
    {
        it("should throw an error if not using singleton pattern", (): void =>
        {
            expect((): FileControllerImpl => new FileControllerImpl(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });

        it("should create an instance with the singleton pattern", (): void =>
        {
            const controller: FileController = FileControllerImpl.getInstance();
            expect(controller).toBeInstanceOf(FileControllerImpl);
        });
    });

    describe("uploadHandler", (): void =>
    {
        it("should handle image upload successfully", async (): Promise<void> =>
        {
            const mockImageResponse: IFileUploadResponse = { path: "https://example.com/image.jpg" };
            mockService.upload = jest.fn().mockResolvedValue(mockImageResponse);

            jest.spyOn(FileControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(201);
                });

            const controller: FileController = FileControllerImpl.getInstance();
            await controller.uploadHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.upload).toHaveBeenCalled();
            expect(mockRes.status).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
        });

        it("should handle error during image upload", async (): Promise<void> =>
        {
            const mockError = new Error("Upload failed");
            mockService.upload = jest.fn().mockRejectedValue(mockError);

            const controller: FileController = FileControllerImpl.getInstance();
            await controller.uploadHandler(mockReq as any, mockRes, mockNext);

            expect(mockService.upload).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(mockError);
        });
    });
});
