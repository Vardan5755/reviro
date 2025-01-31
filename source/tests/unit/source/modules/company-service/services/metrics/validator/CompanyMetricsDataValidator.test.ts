import {
    CompanyDataValidator
} from '@modules/company-service/services/company/validator/CompanyDataValidator';
import {
    CompanyMetricsDataValidator
} from '@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const createdCompanyMetrics = {
    customer_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    name: 'John',
    company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    stripe_account:"reviro",
    created_at: 1733555396353,
    updated_at: 1733555396353
};

const companyMetrics = {
    company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd'
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('CompanyMetricsDataValidator', (): void =>
{
    describe('validateCreateRequestBody', (): void =>
    {
        it('should validate a valid create request body', (): void =>
        {
            const result: ValidationResult = CompanyMetricsDataValidator.validateCreateRequestBody(companyMetrics);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...companyMetrics, name: undefined };
            const result: ValidationResult = CompanyMetricsDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, 'name');
        });
    });

    it('should validate updateRequestBodySchema with valid data', (): void =>
    {
        const validData = {
            id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c',
            total_reviews: 2,
            total_good: 1,
            total_bad: 1,
            total_subscription_amount: 100,
            rating: 3
        };

        const validationResult: ValidationResult = CompanyMetricsDataValidator.validateUpdateRequestBody(validData);
        expect(validationResult).toBeDefined();
    });

    it('should invalidate fetchByIdRequestBodySchema with invalid UUID', (): void =>
    {
        const invalidData = { id: 'invalid-uuid' };

        const validationResult: ValidationResult = CompanyMetricsDataValidator.validateFetchByIdRequestBody(invalidData);
        expect(validationResult.error).not.toBeNull();
        expect(validationResult.error.details[0].message).toContain('"company_id" is required');
    });


    it('should validate fetchByIdRequestBodySchema with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = CompanyMetricsDataValidator.validateFetchByIdRequestBody(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateCustomerMetricsRequestParams with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = CompanyMetricsDataValidator.validateCustomerMetricsRequestParams(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateCustomerMetricsRequestQuery with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = CompanyMetricsDataValidator.validateCustomerMetricsRequestQuery(validData);

        expect(validationResult).toBeDefined();
    });

    describe('outputArrayValidation', (): void =>
    {
        const outputData = {
            data: [
                {
                    ...createdCompanyMetrics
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

        it('validates an array of Company Metrics outputs', (): void =>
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

    it('validates the output schema', (): void =>
    {
        const result: ValidationResult = CompanyMetricsDataValidator.outputValidate({
            company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
            created_at: 1733555396353,
            updated_at: 1733555396353
        });
        expect(result.error).toBeUndefined();
    });

    it('should validate validateFetchCompanyMetricsWithFilterParams with valid data', (): void =>
    {
        const validData = { days: 1 };

        const validationResult: ValidationResult = CompanyMetricsDataValidator["validateFetchCompanyMetricsWithFilterQuery"](validData);

        expect(validationResult).toBeDefined();
    });

    describe('outputValidation', (): void =>
    {
        it('validates the output schema', (): void =>
        {
            const result: ValidationResult = CompanyDataValidator.outputValidate(createdCompanyMetrics);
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

    it('should validate fetch company metrics with filter correctly', (): void =>
    {
        const result: ValidationResult = CompanyMetricsDataValidator.validateFetchCompanyMetricsWithFilterParams({
            id: createdCompanyMetrics.company_id,
        });

        expect(result.error).toBeUndefined();
    });
});
