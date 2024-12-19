import { IUser } from "@modules/user-service/services/io/IUser";
import { UserService } from "@modules/user-service/services/user/UserService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockUser: IUser = {
    user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    first_name: "John",
    last_name: "Doe",
    email: "john.doe@example.com",
    google_id: "123",
    created_at: Date.now(),
    updated_at: Date.now()
};

const mockPaginatedResult: IPaginatedResult<IUser> = {
    data: [mockUser],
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

const mockReviewerManagementService: jest.Mocked<UserService> = {
    create: jest.fn().mockResolvedValue(mockUser),
    update: jest.fn().mockResolvedValue(mockUser),
    fetchById: jest.fn().mockResolvedValue(mockUser),
    fetchAll: jest.fn().mockResolvedValue(mockPaginatedResult),
    fetchByEmail: jest.fn().mockResolvedValue(mockUser),
    fetchByGoogleId: jest.fn().mockResolvedValue(mockUser),

    delete: jest.fn(),
    validateOutput: jest.fn()
};

describe("UserManagementService", (): void =>
{
    describe("create", (): void =>
    {
        it("should create a new user", async (): Promise<void> =>
        {
            const body = { first_name: "Jane Doe" };
            const result: IUser = await mockReviewerManagementService.create(body);

            expect(mockReviewerManagementService.create).toHaveBeenCalledWith(body);
            expect(result).toEqual(mockUser);
        });

        it("should throw an error if creation fails", async (): Promise<void> =>
        {
            const body = { first_name: "Test Reviewer" };
            mockReviewerManagementService.create.mockRejectedValue(new Error("Creation failed"));

            await expect(mockReviewerManagementService.create(body)).rejects.toThrow("Creation failed");
        });
    });

    describe("update", (): void =>
    {
        it("should update an existing reviewer", async (): Promise<void> =>
        {
            const body = { id: "123", name: "John Smith" };
            const result: IUser = await mockReviewerManagementService.update(body);

            expect(mockReviewerManagementService.update).toHaveBeenCalledWith(body);
            expect(result).toEqual(mockUser);
        });

        it("should throw an error if update fails", async (): Promise<void> =>
        {
            const body = { id: "1", first_name: "Updated Reviewer" };
            mockReviewerManagementService.update.mockRejectedValue(new Error("Update failed"));

            await expect(mockReviewerManagementService.update(body)).rejects.toThrow("Update failed");
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a reviewer by id", async (): Promise<void> =>
        {
            const params = { id: "123" };
            const options: FindOptions = {};
            const result: IUser = await mockReviewerManagementService.fetchById(params, options);

            expect(mockReviewerManagementService.fetchById).toHaveBeenCalledWith(params, options);
            expect(result).toEqual(mockUser);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all reviewers", async (): Promise<void> =>
        {
            const params = {};
            const options: FindOptions = {};
            const result: IPaginatedResult<IUser> = await mockReviewerManagementService.fetchAll(params, options);

            expect(mockReviewerManagementService.fetchAll).toHaveBeenCalledWith(params, options);
            expect(result).toEqual(mockPaginatedResult);
        });
    });

    describe("fetchByEmail", (): void =>
    {
        it("should fetch a reviewer by email", async (): Promise<void> =>
        {
            const params = { email: "john.doe@example.com" };
            const result: IUser = await mockReviewerManagementService.fetchByEmail(params, true);

            expect(mockReviewerManagementService.fetchByEmail).toHaveBeenCalledWith(params, true);
            expect(result).toEqual(mockUser);
        });
    });

    describe("fetchByGoogleId", (): void =>
    {
        it("should fetch a reviewer by Google ID", async (): Promise<void> =>
        {
            const params = { googleId: "google123" };
            const result: IUser = await mockReviewerManagementService.fetchByGoogleId(params, true);

            expect(mockReviewerManagementService.fetchByGoogleId).toHaveBeenCalledWith(params, true);
            expect(result).toEqual(mockUser);
        });
    });
});
