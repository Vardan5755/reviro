import {UserUtils} from "@utils/user/UserUtils";
import {ServerError} from "@errors/ServerError";
import {ResourceTypes} from "@errors/io/ErrorInfo";
import {ValidationError} from "@errors/ValidationError";


describe("UserUtils.checkEmailExists", (): void => {
    const mockModel = {
        findOne: jest.fn(),
    };

    const email = "test@example.com";
    const resource: ResourceTypes.USER = ResourceTypes.USER;

    beforeEach((): void => {
        jest.clearAllMocks();
    });

    it("resolves if no existing record is found", async (): Promise<void> => {
        mockModel.findOne.mockResolvedValue(null);

        await expect(UserUtils.checkEmailExists(mockModel as any, email, resource)).resolves.toBeUndefined();

        expect(mockModel.findOne).toHaveBeenCalledWith({where: {email}});
    });

    it("throws ServerError if model.findOne throws an error", async (): Promise<void> => {
        const dbError = new Error("DB connection failed");
        mockModel.findOne.mockRejectedValue(dbError);

        await expect(UserUtils.checkEmailExists(mockModel as any, email, resource)).rejects.toThrow(ServerError);

        try {
            await UserUtils.checkEmailExists(mockModel as any, email, resource);
        } catch (err) {
            expect(err).toBeInstanceOf(ServerError);
            expect(err.message).toContain(`Failed to find ${resource} with email ${email}`);
            expect(err.message).toContain(dbError.message);
        }
    });

    it("throws ValidationError if an existing record is found", async (): Promise<void> => {
        mockModel.findOne.mockResolvedValue({id: 1, email});

        await expect(UserUtils.checkEmailExists(mockModel as any, email, resource))
            .rejects.toThrow(ValidationError);

        await expect(UserUtils.checkEmailExists(mockModel as any, email, resource))
            .rejects.toMatchObject({
                message: `${resource} with email ${email} already exists`,
                fields: ["email"],
            });
    });

    it("passes additional filters to findOne query", async (): Promise<void> => {
        mockModel.findOne.mockResolvedValue(null);

        const filters = {isActive: true, verified: true};

        await expect(UserUtils.checkEmailExists(mockModel as any, email, resource, filters)).resolves.toBeUndefined();

        expect(mockModel.findOne).toHaveBeenCalledWith({where: {email, ...filters}});
    });
});
