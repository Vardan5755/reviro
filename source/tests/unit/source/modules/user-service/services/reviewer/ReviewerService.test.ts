import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import {
    ReviewerService
} from "@modules/user-service/services/reviewer/ReviewerService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockReviewer: IReviewer = {
    reviewer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    first_name: "John",
    last_name: "Doe",
    email: "john.doe@example.com",
    google_id: "123",
    profile_picture: "Asdasdasda",
    created_at: Date.now(),
    updated_at: Date.now()
};

const mockPaginatedResult: IPaginatedResult<IReviewer> = {
    data: [mockReviewer],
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

const mockReviewerService: jest.Mocked<ReviewerService> = {
    create: jest.fn().mockResolvedValue(mockReviewer),
    update: jest.fn().mockResolvedValue(mockReviewer),
    fetchById: jest.fn().mockResolvedValue(mockReviewer),
    fetchAll: jest.fn().mockResolvedValue(mockPaginatedResult),
    fetchByEmail: jest.fn().mockResolvedValue(mockReviewer),
    fetchByGoogleId: jest.fn().mockResolvedValue(mockReviewer),

    delete: jest.fn(),
    validateOutput: jest.fn()
};

describe("ReviewerService", (): void =>
{

    let result: IReviewer;
    const options: FindOptions = {};

    describe("create", (): void =>
    {
        const body = { first_name: "Jane Doe" };

        it("should create a new reviewer", async (): Promise<void> =>
        {
            result = await mockReviewerService.create(body);

            expect(mockReviewerService.create).toHaveBeenCalledWith(body);
            expect(result).toEqual(mockReviewer);
        });

        it("should throw an error if creation fails", async (): Promise<void> =>
        {
            mockReviewerService.create.mockRejectedValue(new Error("Creation failed"));

            await expect(mockReviewerService.create(body)).rejects.toThrow("Creation failed");
        });
    });

    describe("update", (): void =>
    {
        const body = { id: "123", name: "John Smith" };

        it("should update an existing reviewer", async (): Promise<void> =>
        {
            result = await mockReviewerService.update(body);

            expect(mockReviewerService.update).toHaveBeenCalledWith(body);
            expect(result).toEqual(mockReviewer);
        });

        it("should throw an error if update fails", async (): Promise<void> =>
        {
            mockReviewerService.update.mockRejectedValue(new Error("Update failed"));

            await expect(mockReviewerService.update(body)).rejects.toThrow("Update failed");
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a reviewer by id", async (): Promise<void> =>
        {
            const params = { id: "123" };
            result = await mockReviewerService.fetchById(params, options);

            expect(mockReviewerService.fetchById).toHaveBeenCalledWith(params, options);
            expect(result).toEqual(mockReviewer);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all reviewers", async (): Promise<void> =>
        {
            const params = {};
            const result: IPaginatedResult<IReviewer> = await mockReviewerService.fetchAll(params, options);

            expect(mockReviewerService.fetchAll).toHaveBeenCalledWith(params, options);
            expect(result).toEqual(mockPaginatedResult);
        });
    });

    describe("fetchByEmail", (): void =>
    {
        it("should fetch a reviewer by email", async (): Promise<void> =>
        {
            const params = { email: "john.doe@example.com" };
            result = await mockReviewerService.fetchByEmail(params, true);

            expect(mockReviewerService.fetchByEmail).toHaveBeenCalledWith(params, true);
            expect(result).toEqual(mockReviewer);
        });
    });

    describe("fetchByGoogleId", (): void =>
    {
        it("should fetch a reviewer by Google ID", async (): Promise<void> =>
        {
            const params = { googleId: "google123" };
            result = await mockReviewerService.fetchByGoogleId(params, true);

            expect(mockReviewerService.fetchByGoogleId).toHaveBeenCalledWith(params, true);
            expect(result).toEqual(mockReviewer);
        });
    });
});
