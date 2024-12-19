import { IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";

const mockService: Service = {
    create: jest.fn().mockResolvedValue({ id: 1, name: "test" }),
    update: jest.fn().mockResolvedValue({ id: 1, name: "updated test" }),
    delete: jest.fn().mockResolvedValue({
        success: true,
        message: "Deleted successfully"
    }),
    fetchAll: jest.fn().mockResolvedValue([]),
    fetchById: jest.fn().mockResolvedValue({ id: 1, name: "test" }),
    validateOutput: jest.fn<{} | {}[], [{} | {}[]]>()
};

describe("Service Interface Unit Tests", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    test("should call create method with correct parameters", async (): Promise<void> =>
    {
        const body = { name: "test" };
        const result: {} = await mockService.create(body);

        expect(mockService.create).toHaveBeenCalledWith(body);
        expect(result).toEqual({ id: 1, name: "test" });
    });

    test("should call update method with correct parameters", async (): Promise<void> =>
    {
        const body = { id: 1, name: "updated test" };
        const result: {} = await mockService.update(body);

        expect(mockService.update).toHaveBeenCalledWith(body);
        expect(result).toEqual({ id: 1, name: "updated test" });
    });

    test("should call delete method and return correct result", async (): Promise<void> =>
    {
        const params = { id: 1 };
        const result: IDeleteBody = await mockService.delete(params);

        expect(mockService.delete).toHaveBeenCalledWith(params);
        expect(result).toEqual({
            success: true,
            message: "Deleted successfully"
        });
    });

    test("should call fetchAll method with correct options", async (): Promise<void> =>
    {
        const options = { where: { status: "active" } };
        const result: IPaginatedResult<{}> = await mockService.fetchAll(options);

        expect(mockService.fetchAll).toHaveBeenCalledWith(options);
        expect(result).toEqual([]);
    });

    test("should call fetchById method with correct parameters", async (): Promise<void> =>
    {
        const params = { id: 1 };
        const result: {} = await mockService.fetchById(params);

        expect(mockService.fetchById).toHaveBeenCalledWith(params);
        expect(result).toEqual({ id: 1, name: "test" });
    });

    test("should call validateOutput method with correct parameters", (): void =>
    {
        const params = { name: "test" };

        (mockService.validateOutput as jest.Mock).mockReturnValue({ name: "test" });

        const result: {} | {}[] = mockService.validateOutput(params);

        expect(mockService.validateOutput).toHaveBeenCalledWith(params);
        expect(result).toEqual({ name: "test" });
    });

    test("should return an empty array when fetchAll is called with no options", async (): Promise<void> =>
    {
        const result: IPaginatedResult<{}> = await mockService.fetchAll({});

        expect(mockService.fetchAll).toHaveBeenCalledWith({});
        expect(result).toEqual([]);
    });

    test("should return correct result when validateOutput is called with an array", (): void =>
    {
        const paramsArray: { name: string }[] = [
            { name: "test1" },
            { name: "test2" }
        ];

        (mockService.validateOutput as jest.Mock).mockReturnValue(paramsArray);

        const result: {} | {}[] = mockService.validateOutput(paramsArray);

        expect(mockService.validateOutput).toHaveBeenCalledWith(paramsArray);
        expect(result).toEqual(paramsArray);
    });
});
