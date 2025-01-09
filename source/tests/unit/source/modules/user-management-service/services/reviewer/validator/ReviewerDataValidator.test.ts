import {
    ReviewerDataValidator
} from '@modules/user-service/services/reviewer/validator/ReviewerDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('source/utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const reviewer = {
    location_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
    first_name: 'John',
    last_name: 'Doe',
    email: 'john.doe@example.com',
    google_id: '123',
    profile_picture: 'Asdasdasda'
};

const expectValidationError = (result: any, messageFragment: any): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('ReviewerDataValidator', (): void =>
{
    describe('validateCreateRequestBody', (): void =>
    {
        it('should validate a valid create request body', (): void =>
        {
            const result: ValidationResult = ReviewerDataValidator.validateCreateRequestBody(reviewer);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...reviewer, first_name: undefined };
            const result: ValidationResult = ReviewerDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, 'first_name');
        });
    });

    describe('validateGetReviewerByEmailRequestBody', (): void =>
    {
        it('validates a valid request body', (): void =>
        {
            const result: ValidationResult = ReviewerDataValidator.validateFetchReviewerByEmailRequestBody({
                email: 'john.doe@example.com'
            });
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid email format', (): void =>
        {
            const invalidData = { email: 'invalid-email' };
            const result: ValidationResult = ReviewerDataValidator.validateFetchReviewerByEmailRequestBody(invalidData);
            expectValidationError(result, 'email');
        });
    });

    describe('validateDeleteRequestBody', (): void =>
    {
        const validData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };

        it('validates a valid delete request body', (): void =>
        {
            const result: ValidationResult = ReviewerDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid id', (): void =>
        {
            const invalidData = { id: 555 };
            const result: ValidationResult = ReviewerDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('outputValidation', (): void =>
    {
        const outputData = {
            ...reviewer,
            reviewer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
            created_at: Date.now(),
            updated_at: Date.now()
        };

        it('validates the output schema', (): void =>
        {
            const result: ValidationResult = ReviewerDataValidator.outputValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = {
                reviewer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                first_name: 'John'
            };
            const result: ValidationResult = ReviewerDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'last_name');
        });
    });

    describe('outputArrayValidation', (): void =>
    {
        const outputData =
            {
                data: [
                    {
                        ...reviewer,
                        reviewer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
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
            const result: ValidationResult = ReviewerDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid array data', (): void =>
        {
            const invalidData = [
                {
                    reviewer_id: 'invalid-uuid',
                    first_name: 'John'
                }
            ];
            const result: ValidationResult = ReviewerDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain('must be of type object');
        });
    });
});
