import Reviewer from "@config/db/models/Reviewer";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewerControllerImpl
} from "@modules/user-service/controllers/reviewer/impl/ReviewerControllerImpl";
import {
    ReviewerController
} from "@modules/user-service/controllers/reviewer/ReviewerController";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import {
    ReviewerService
} from "@modules/user-service/services/reviewer/ReviewerService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { NextFunction, Request, Response } from "express";

jest.mock("@modules/user-service/services/reviewer/ReviewerService");

jest.mock("@config/db/models/Reviewer", () =>
{
    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                reviewer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John",
                last_name: "Doe",
                email: "john.doe@example.com",
                google_id: "123",
                profile_picture: "Asdasdasda",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }),
        destroy: jest.fn().mockReturnValue({
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        reviewer_id: "381efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        first_name: "John",
                        last_name: "Doe",
                        email: "john.doe@example.com",
                        google_id: "123",
                        profile_picture: "Asdasdasda",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ]
        ]),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                reviewer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John",
                last_name: "Doe",
                email: "john.doe@example.com",
                google_id: "123",
                profile_picture: "Asdasdasda",
                created_at: Date.now(),
                updated_at: Date.now()
            }),
            update: jest.fn().mockResolvedValue({
                reviewer_id: "381efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John",
                last_name: "Doe",
                email: "john.doe@example.com",
                google_id: "123",
                profile_picture: "Asdasdasda",
                created_at: Date.now(),
                updated_at: Date.now()
            }),
            destroy: jest.fn().mockResolvedValue({
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                deleteCount: 1
            })
        }),
        count: jest.fn(),
        findAndCountAll: jest.fn().mockResolvedValue({
            rows: [
                {
                    toJSON: jest.fn().mockReturnValue({
                        reviewer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        first_name: "John",
                        last_name: "Doe",
                        email: "john.doe@example.com",
                        google_id: "123",
                        profile_picture: "Asdasdasda",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ],
            count: 1
        })
    };
});

const mockReviewer: IReviewer = {
    reviewer_id: "123",
    location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    first_name: "John",
    last_name: "Doe",
    email: "john.doe@example.com",
    google_id: "123",
    profile_picture: "Asdasdasda",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("ReviewerManagementControllerImpl", (): void =>
{
    let controller: ReviewerControllerImpl;
    let serviceMock: jest.Mocked<ReviewerService>;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: jest.Mocked<NextFunction>;

    beforeEach((): void =>
    {
        serviceMock = {
            create: jest.fn(),
            delete: jest.fn(),
            update: jest.fn(),
            fetchById: jest.fn(),
            fetchAll: jest.fn()
        } as unknown as jest.Mocked<ReviewerService>;

        req = {
            body: {},
            params: {},
            query: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            send: jest.fn(),
            json: jest.fn()
        };
        next = jest.fn();

        controller = ReviewerControllerImpl.getInstance() as ReviewerControllerImpl;
    });

    describe("Singleton enforcement", (): void =>
    {
        it("should throw InstantiationError if instantiated directly without enforce", (): void =>
        {
            expect((): ReviewerControllerImpl => new ReviewerControllerImpl(serviceMock, undefined as any)).toThrow(InstantiationError);
        });

        it("should return a singleton instance", (): void =>
        {
            const instance1: ReviewerController = ReviewerControllerImpl.getInstance();
            const instance2: ReviewerController = ReviewerControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe("createHandler", (): void =>
    {
        it("should handle successful reviewer creation", async (): Promise<void> =>
        {
            serviceMock.create.mockResolvedValue(mockReviewer);

            req.body = mockReviewer;

            jest.spyOn(ReviewerControllerImpl.prototype, "handleSuccessResponse")

                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(201).send(mockReviewer);
                });

            await controller.createHandler(req as Request, res as unknown as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.send).toHaveBeenCalledWith(mockReviewer);
        });
    });

    describe("deleteHandler", (): void =>
    {
        it("should handle successful deletion", async (): Promise<void> =>
        {
            const mockResponse = {
                id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                deleteCount: 1
            };

            req.params = { id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            jest.spyOn(ReviewerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send(mockResponse);
                });

            serviceMock.delete.mockResolvedValue(mockResponse);

            await controller.deleteHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("updateHandler", (): void =>
    {
        it("should handle successful updates", async (): Promise<void> =>
        {
            serviceMock.update.mockResolvedValue(mockReviewer);

            req.body = { first_name: "Artur" };
            req.params = { id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            jest.spyOn(ReviewerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send();
                });

            await controller.updateHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });

    describe("fetchByIdHandler", (): void =>
    {
        it("should handle successful retrieval by ID", async (): Promise<void> =>
        {
            serviceMock.fetchById.mockResolvedValue(mockReviewer);
            req.params = { id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" };

            jest.spyOn(ReviewerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send();
                });

            await controller.fetchByIdHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });

        it("should handle errors during fetch by ID", async (): Promise<void> =>
        {
            const mockError = new Error("\"id\" is required");
            mockError.name = "ValidationError";

            await controller.fetchByIdHandler(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(mockError);
        });
    });

    describe("fetchAllHandler", (): void =>
    {
        it("should handle errors during fetch all", async (): Promise<void> =>
        {
            const mockError = new Error("\"pages.total_items\" is required");
            mockError.name = "ValidationError";

            await controller.fetchAllHandler(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(mockError);
        });

        it("should handle successful retrieval of all reviewers", async (): Promise<void> =>
        {
            const mockResult: IPaginatedResult<any> = {
                data: [{ id: "123", name: "John Doe" }],
                pages: {
                    current: 1,
                    hasNext: false,
                    hasPrev: false,
                    next: 0,
                    prev: 0,
                    total_pages: 1,
                    total_items: 1
                }
            };

            jest.spyOn(ReviewerControllerImpl.prototype, "handleSuccessResponse")
                .mockImplementation((res: Response<any, Record<string, any>>): void =>
                {
                    res.status(200).send();
                });

            req.query = { page: "1", limit: "10" };

            serviceMock.fetchAll.mockResolvedValue(mockResult);

            (Reviewer.count as jest.Mock).mockResolvedValue(1);

            await controller.fetchAllHandler(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.send).toHaveBeenCalled();
        });
    });
});
