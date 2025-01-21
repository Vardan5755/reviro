import {
    ReviewerDataValidator
} from '@modules/user-service/services/reviewer/validator/ReviewerDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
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


    describe('validateFetchReviewerByGoogleIdRequestBody', (): void =>
    {
        it('validates a valid request body', (): void =>
        {
            const validData = { google_id: '123' };
            const result: ValidationResult = ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing google_id', (): void =>
        {
            const invalidData = {};
            const result: ValidationResult = ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody(invalidData);
            expectValidationError(result, 'google_id');
        });
    });

    describe('validateUpdateRequestBody', (): void =>
    {
        it('validates a valid update request body', (): void =>
        {
            const validData = {
                location_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                first_name: 'John',
                last_name: 'Doe',
                google_id: '123',
                profile_picture: 'Asdasdasda'
            };
            const result: ValidationResult = ReviewerDataValidator.validateUpdateRequestBody(validData);
            expect(result.error).toBeUndefined();
        });


        it('returns an error for invalid email format in update request body', (): void =>
        {
            const invalidData = { ...reviewer, email: 'invalid-email' };
            const result: ValidationResult = ReviewerDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, 'email');
        });

        it('returns an error for invalid location_id in update request body', (): void =>
        {
            const invalidData = { ...reviewer, location_id: 'invalid-uuid' };
            const result: ValidationResult = ReviewerDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, 'location_id');
        });
    });

    describe('validateUpdateRequestParams', (): void =>
    {
        it('validates valid update request parameters', (): void =>
        {
            const validData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };
            const result: ValidationResult = ReviewerDataValidator.validateUpdateRequestParams(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required parameter', (): void =>
        {
            const invalidData = {};
            const result: ValidationResult = ReviewerDataValidator.validateUpdateRequestParams(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('outputAttributesValidate', (): void =>
    {
        it('validates valid output attributes', (): void =>
        {
            const validData = {
                data: [{
                    reviewer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                    first_name: 'John',
                    last_name: 'Doe',
                    email: 'john.doe@example.com',
                    google_id: '123',
                    profile_picture: 'Asdasdasda',
                    created_at: Date.now(),
                    updated_at: Date.now()
                }],
                pages:{
                    current: 1,
                    hasNext: true,
                    hasPrev: true,
                    next:1,
                    prev:3,
                    total_pages:2,
                    total_items: 10
                }
            };
            const result: ValidationResult = ReviewerDataValidator.outputAttributesValidate(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid email format', (): void =>
        {
            const invalidData = { ...reviewer, email: 'invalid-email' };
            const result: ValidationResult = ReviewerDataValidator.outputAttributesValidate(invalidData);
            expectValidationError(result, 'data');
        });

        it('returns an error for invalid `reviewer_id` format', (): void =>
        {
            const invalidData = { data:[{...reviewer, reviewer_id: 'invalid-uuid'}] };
            const result: ValidationResult = ReviewerDataValidator.outputAttributesValidate(invalidData);
            expectValidationError(result, 'reviewer_id');
        });

        it('returns an error for missing `created_at` field', (): void =>
        {
            const invalidData = { data:[{...reviewer, created_at: undefined}] };
            const result: ValidationResult = ReviewerDataValidator.outputAttributesValidate(invalidData);
            expectValidationError(result, 'pages');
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
