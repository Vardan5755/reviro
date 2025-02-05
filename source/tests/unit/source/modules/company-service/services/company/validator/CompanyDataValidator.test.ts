import {
    CompanyDataValidator
} from '@modules/company-service/services/company/validator/CompanyDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const company = {
    billing: {
        street: 'abc',
        city: 'avs',
        country: 'Armenia',
        postcode: '1234'
    },
    customer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
    stripe_account:"reviro",
    website: 'https://businesssolutions.com',
    nature_of_business: 'Business',
    size: 'size2',
    image: 'bbb',
    name: 'Example Company'
};

const createdData = {
    billing: {
        company_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
        billing_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
        customer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
        street: 'abc',
        city: 'avs',
        country: 'Armenia',
        postcode: '1234',
        created_at: Date.now(),
        updated_at: Date.now()
    },
    customer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
    stripe_account:"reviro",
    website: 'https://businesssolutions.com',
    nature_of_business: 'Business',
    size: 'size2',
    image: 'bbb',
    name: 'Example Company',
    company_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
    created_at: Date.now(),
    updated_at: Date.now()
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('CompanyDataValidator', (): void =>
{
    describe('validateCreateRequestBody', (): void =>
    {
        it('should validate a valid create request body', (): void =>
        {
            const result: ValidationResult = CompanyDataValidator.validateCreateRequestBody(company);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...company, name: undefined };
            const result: ValidationResult = CompanyDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, 'name');
        });
    });

    describe('validateDeleteRequestBody', (): void =>
    {
        const validData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };

        it('validates a valid delete request body', (): void =>
        {
            const result: ValidationResult = CompanyDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid id', (): void =>
        {
            const invalidData = { id: 555 };
            const result: ValidationResult = CompanyDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('outputValidation', (): void =>
    {
        it('validates the output schema', (): void =>
        {
            const result: ValidationResult = CompanyDataValidator.outputValidate(createdData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = {
                company_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                name: 'John'
            };
            const result: ValidationResult = CompanyDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'customer_id');
        });
    });

    describe('outputArrayValidation', (): void =>
    {
        const outputData = {
            data: [
                {
                    ...createdData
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
            const result: ValidationResult = CompanyDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid array data', (): void =>
        {
            const invalidData: {
                company_id: string;
                name: string
            }[] = [{ company_id: 'invalid-uuid', name: 'John' }];
            const result: ValidationResult = CompanyDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain('must be of type object');
        });
    });

    it('should validate fetchByIdRequestBodySchema with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = CompanyDataValidator.validateFetchByIdRequestBody(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateUpdateRequestParams with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = CompanyDataValidator.validateUpdateRequestParams(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateUpdateRequestParams with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = CompanyDataValidator.validateFetchByStripeId(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate outputCompanyAttributesSchema with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = CompanyDataValidator.outputAttributesArrayValidate(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateAddPaymentMethod with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = CompanyDataValidator.validateAddPaymentMethod(validData);

        expect(validationResult).toBeDefined();
    });

    it('should invalidate fetchByIdRequestBodySchema with invalid UUID', (): void =>
    {
        const invalidData = { id: 'invalid-uuid' };

        const validationResult: ValidationResult = CompanyDataValidator.validateFetchByIdRequestBody(invalidData);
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

        const validationResult: ValidationResult = CompanyDataValidator.validateUpdateRequestBody(validData);
        expect(validationResult).toBeDefined();
    });
});
