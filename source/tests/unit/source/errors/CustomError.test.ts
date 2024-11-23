import { CustomError } from "@errors/CustomError";

describe("CustomError", (): void =>
{
    it("should be instantiated with correct properties", (): void =>
    {
        const errorData = { someKey: "someValue" };
        const error = new (CustomError as any)("TestError", errorData);

        expect(error.name).toBe("TestError");
        expect(error.message).toBeUndefined();
        expect(error.status).toBeUndefined();
        expect(error.code).toBeUndefined();
        expect(error.data).toEqual(errorData);

        expect(error.stack).toBeDefined();
    });

    it("should handle missing data argument correctly", (): void =>
    {
        const error = new (CustomError as any)("TestError");

        expect(error.name).toBe("TestError");
        expect(error.data).toBeUndefined();
    });

    it("should have a stack trace property after instantiation", (): void =>
    {
        const error = new (CustomError as any)("TestError");
        expect(error.stack).toBeDefined();
    });
});
