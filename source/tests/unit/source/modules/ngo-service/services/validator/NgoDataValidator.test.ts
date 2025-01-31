import {
    NgoDataValidator
} from '@modules/ngo-service/services/validator/NgoDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const ngo = {
    company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    location_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    reviewer_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd'
};

const data = {
    ngo_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    location_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    reviewer_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    created_at: Date.now(),
    updated_at: Date.now()
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('NgoDataValidator', (): void =>
{
    describe('validateCreateRequestBody', (): void =>
    {
        it('should validate a valid create request body', (): void =>
        {
            const result: ValidationResult = NgoDataValidator.validateCreateRequestBody(ngo);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...ngo, name: undefined };
            const result: ValidationResult = NgoDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, 'name');
        });
    });

    describe('validateDeleteRequestBody', (): void =>
    {
        const validData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };

        it('validates a valid delete request body', (): void =>
        {
            const result: ValidationResult = NgoDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid id', (): void =>
        {
            const invalidData = { id: 555 };
            const result: ValidationResult = NgoDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('outputValidation', (): void =>
    {
        it('validates the output schema', (): void =>
        {
            const result: ValidationResult = NgoDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = { ngo_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };
            const result: ValidationResult = NgoDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'company_id');
        });
    });

    describe('outputArrayValidation', (): void =>
    {
        const outputData = {
            data: [
                {
                    ...data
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
        };

        it('validates an array of reviewer outputs', (): void =>
        {
            const result: ValidationResult = NgoDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid array data', (): void =>
        {
            const invalidData: {
                ngo_id: string
            }[] = [{ ngo_id: 'invalid-uuid' }];
            const result: ValidationResult = NgoDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain('must be of type object');
        });
    });

    it('should validate fetchByIdRequestBodySchema with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = NgoDataValidator.validateFetchByIdRequestBody(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateUpdateRequestParams with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = NgoDataValidator.validateUpdateRequestParams(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate outputAttributesValidate with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = NgoDataValidator.outputAttributesValidate(validData);

        expect(validationResult).toBeDefined();
    });

    it('should invalidate fetchByIdRequestBodySchema with invalid UUID', (): void =>
    {
        const invalidData = { id: 'invalid-uuid' };

        const validationResult: ValidationResult = NgoDataValidator.validateFetchByIdRequestBody(invalidData);
        expect(validationResult.error).not.toBeNull();
        expect(validationResult.error.details[0].message).toContain('"id" must be a valid GUID');
    });

    it('should validate updateRequestBodySchema with valid data', (): void =>
    {
        const validData = {
            id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c',
            name: 'Updated Company Name',
            image: null,
            website: 'http://newexample.com',
            nature_of_business: 'Tech',
            size: 'Medium',
            billing: {}
        };

        const validationResult: ValidationResult = NgoDataValidator.validateUpdateRequestBody(validData);
        expect(validationResult).toBeDefined();
    });
});
