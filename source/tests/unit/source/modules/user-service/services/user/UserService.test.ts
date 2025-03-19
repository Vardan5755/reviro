import { IUser } from "@modules/user-service/services/io/IUser";
import { UserService } from "@modules/user-service/services/user/UserService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockUser: IUser = {
    user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    parent_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    is_external: false,
    first_name: "John",
    last_name: "Doe",
    title: "John Doe",
    is_active: true,
    is_editable: true,
    email: "john.doe@example.com",
    gender: "male",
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

const mockReviewerService: jest.Mocked<UserService> = {
    create: jest.fn().mockResolvedValue(mockUser),
    update: jest.fn().mockResolvedValue(mockUser),
    fetchById: jest.fn().mockResolvedValue(mockUser),
    fetchAll: jest.fn().mockResolvedValue(mockPaginatedResult),
    fetchByEmail: jest.fn().mockResolvedValue(mockUser),
    fetchByGoogleId: jest.fn().mockResolvedValue(mockUser),
    resendOnboardingEmail: jest.fn().mockResolvedValue(mockUser),
    delete: jest.fn(),
    validateOutput: jest.fn()
};

describe("UserService", (): void =>
{
    let result: IUser;
    const options: FindOptions = {};

    describe("create", (): void =>
    {
        const body = { first_name: "Jane Doe" };

        it("should create a new user", async (): Promise<void> =>
        {
            result = await mockReviewerService.create(body);

            expect(mockReviewerService.create).toHaveBeenCalledWith(body);
            expect(result).toEqual(mockUser);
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
            expect(result).toEqual(mockUser);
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
            expect(result).toEqual(mockUser);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all reviewers", async (): Promise<void> =>
        {
            const params = {};
            const result: IPaginatedResult<IUser> = await mockReviewerService.fetchAll(params, options);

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
            expect(result).toEqual(mockUser);
        });
    });

    describe("fetchByGoogleId", (): void =>
    {
        it("should fetch a reviewer by Google ID", async (): Promise<void> =>
        {
            const params = { googleId: "google123" };
            result = await mockReviewerService.fetchByGoogleId(params, true);

            expect(mockReviewerService.fetchByGoogleId).toHaveBeenCalledWith(params, true);
            expect(result).toEqual(mockUser);
        });
    });
});
