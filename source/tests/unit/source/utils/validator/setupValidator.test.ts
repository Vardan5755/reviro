import Joi, { ValidationResult } from "joi";
import { setupValidator } from "@utils/validator/SetupValidator";

describe("setupValidator", (): void =>
{
    let result: ValidationResult;
    const schema = Joi.object({
        name: Joi.string().required(),
        age: Joi.number().required()
    });

    it("should validate an object against an object schema successfully", (): void =>
    {
        const obj = { name: "John", age: 30 };

        result = setupValidator(obj, schema);

        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(obj);
    });

    it("should return an error for an invalid object against an object schema", (): void =>
    {
        const obj = { name: "John" };

        result = setupValidator(obj, schema);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toContain("\"age\" is required");
    });

    it("should validate an array against an array schema successfully", (): void =>
    {
        const schema = Joi.array().items(Joi.string().required());

        const obj: string[] = [
            "item1",
            "item2"
        ];

        result = setupValidator(obj, schema);

        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(obj);
    });

    it("should return an error for an invalid array against an array schema", (): void =>
    {
        const schema = Joi.array().items(Joi.string().required());

        const obj: (string | number)[] = [
            "item1",
            2
        ];

        result = setupValidator(obj, schema);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toContain("\"[1]\" must be a string");
    });

    it("should strip unknown properties from the object", (): void =>
    {
        const obj = { name: "John", age: 30, extra: "extraData" };

        result = setupValidator(obj, schema);

        expect(result.error).toBeUndefined();
        expect(result.value).toEqual({ name: "John", age: 30 });
    });

    it("should handle empty object validation", (): void =>
    {
        const obj = {};

        result = setupValidator(obj, schema);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toContain("\"name\" is required");
    });
});
