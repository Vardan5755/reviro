import {
    UserDataValidator
} from '@modules/user-service/services/user/validator/UserDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const user = {
    first_name: 'John',
    last_name: 'Doe',
    email: 'john.doe@example.com',
    password: 'password',
    google_id: '123'
};

const expectValidationError = (result: any, messageFragment: any): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('UserDataValidator', (): void =>
{
    describe('validateCreateRequestBody', (): void =>
    {
        it('should validate a valid create request body', (): void =>
        {
            const result: ValidationResult = UserDataValidator.validateCreateRequestBody(user);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...user, first_name: undefined };
            const result: ValidationResult = UserDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, 'first_name');
        });
    });

    describe('validateGetUserByEmailRequestBody', (): void =>
    {
        it('validates a valid request body', (): void =>
        {
            const result: ValidationResult = UserDataValidator.validateFetchUserByEmailRequestBody({
                email: 'john.doe@example.com'
            });
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid email format', (): void =>
        {
            const invalidData = { email: 'invalid-email' };
            const result: ValidationResult = UserDataValidator.validateFetchUserByEmailRequestBody(invalidData);
            expectValidationError(result, 'email');
        });
    });

    describe('validateDeleteRequestBody', (): void =>
    {
        const validData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };

        it('validates a valid delete request body', (): void =>
        {
            const result: ValidationResult = UserDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid id', (): void =>
        {
            const invalidData = { id: 555 };
            const result: ValidationResult = UserDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('outputValidation', (): void =>
    {
        const outputData = {
            ...user,
            user_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
            created_at: Date.now(),
            updated_at: Date.now()
        };

        it('validates the output schema', (): void =>
        {
            const result: ValidationResult = UserDataValidator.outputValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = {
                user_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                first_name: 'John'
            };
            const result: ValidationResult = UserDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'last_name');
        });
    });

    describe('validateFetchUserByGoogleIdRequestBody', (): void =>
    {
        it('validates a valid Google ID request body', (): void =>
        {
            const validData = { google_id: '123' };
            const result: ValidationResult = UserDataValidator.validateFetchUserByGoogleIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing google_id field', (): void =>
        {
            const invalidData = {};
            const result: ValidationResult = UserDataValidator.validateFetchUserByGoogleIdRequestBody(invalidData);
            expectValidationError(result, 'google_id');
        });
    });

    describe('validateUpdateRequestBody', (): void =>
    {

        it('returns an error for invalid id format', (): void =>
        {
            const invalidData = { id: 'invalid-id-format', first_name: 'John', last_name: 'Doe' };
            const result: ValidationResult = UserDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, 'id');
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd', first_name: 'John' };
            const result: ValidationResult = UserDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('validateUpdateRequestParams', (): void =>
    {
        it('validates valid update request parameters', (): void =>
        {
            const validData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };
            const result: ValidationResult = UserDataValidator.validateUpdateRequestParams(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing id parameter', (): void =>
        {
            const invalidData = {};
            const result: ValidationResult = UserDataValidator.validateUpdateRequestParams(invalidData);
            expectValidationError(result, 'id');
        });

        it('returns an error for invalid id format', (): void =>
        {
            const invalidData = { id: 'invalid-id-format' };
            const result: ValidationResult = UserDataValidator.validateUpdateRequestParams(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('validateFetchByIdRequestBody', (): void =>
    {
        it('validates a valid ID request body', (): void =>
        {
            const validData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };
            const result: ValidationResult = UserDataValidator.validateFetchByIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing id field', (): void =>
        {
            const invalidData = {};
            const result: ValidationResult = UserDataValidator.validateFetchByIdRequestBody(invalidData);
            expectValidationError(result, 'id');
        });

        it('returns an error for invalid id format', (): void =>
        {
            const invalidData = { id: 'invalid-id-format' };
            const result: ValidationResult = UserDataValidator.validateFetchByIdRequestBody(invalidData);
            expectValidationError(result, 'id');
        });
    });


    describe('outputAttributesValidate', (): void =>
    {
        it('returns an error for invalid email format', (): void =>
        {
            const invalidData = {
                user_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                first_name: 'John',
                last_name: 'Doe',
                email: 'invalid-email'
            };
            const result: ValidationResult = UserDataValidator.outputAttributesValidate(invalidData);
            expectValidationError(result, 'data');
        });

    });

    describe('outputArrayValidation', (): void =>
    {
        const outputData =
            {
                data: [
                    {
                        ...user,
                        user_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                        created_at: Date.now(),
                        updated_at: Date.now()
                    }
                ],
                pages: {
                    current: 1,
                    hasNext: false,
                    total_pages: 1,
                    total_items: 1,
                    hasPrev: false,
                    prev: 1,
                    next: 2
                }
            }
        ;

        it('validates an array of reviewer outputs', (): void =>
        {
            const result: ValidationResult = UserDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid array data', (): void =>
        {
            const invalidData: Record<string, string>[] = [{
                user_id: 'invalid-uuid',
                first_name: 'John'
            }];
            const result: ValidationResult = UserDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain('must be of type object');
        });
    });
});
