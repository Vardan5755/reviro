import {
    ImageDataValidator
} from '@modules/file-service/services/validator/ImageDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const image = {
    image:"asdas"
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('ImageDataValidator', (): void =>
{
    let result: ValidationResult;

    describe('outputValidate', (): void =>
    {
        it('should validate a validate output', (): void =>
        {
            result = ImageDataValidator.outputValidate(image);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for validate output', (): void =>
        {
            const invalidData = { image: undefined };
            result = ImageDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'image');
        });
    });
});
