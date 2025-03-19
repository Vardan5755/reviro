import { FileDataValidator } from "@modules/file-service/services/validator/FileDataValidator";
import joi, { ValidationResult } from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const image = {
    image: "asdas"
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("FileDataValidator", (): void =>
{
    let result: ValidationResult;

    describe("outputValidate", (): void =>
    {
        it("should validate a validate output", (): void =>
        {
            result = FileDataValidator.outputValidate(image);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for validate output", (): void =>
        {
            const invalidData = { image: undefined };
            result = FileDataValidator.outputValidate(invalidData);
            expectValidationError(result, "image");
        });
    });
});
