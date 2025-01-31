import {
    LocationDataValidator
} from '@modules/location-service/services/location/validator/LocationDataValidator';
import {
    LocationMetricsDataValidator
} from '@modules/location-service/services/metrics/validator/LocationMetricsDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const createdLocationMetrics = {
    customer_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    slug: 'asdasdsdasdasd',
    name: 'John',
    heroboard_name: 'heroboard_name',
    is_initial_fetch:true,
    company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    location_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    created_at: 1733555396353,
    updated_at: 1733555396353
};

const locationMetrics = {
    location_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd'
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('LocationMetricsDataValidator', (): void =>
{
    describe('validateCreateRequestBody', (): void =>
    {
        it('should validate a valid create request body', (): void =>
        {
            const result: ValidationResult = LocationMetricsDataValidator.validateCreateRequestBody(locationMetrics);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...locationMetrics, name: undefined };
            const result: ValidationResult = LocationMetricsDataValidator.validateCreateRequestBody(invalidData);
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

        const validationResult: ValidationResult = LocationMetricsDataValidator.validateUpdateRequestBody(validData);
        expect(validationResult).toBeDefined();
    });

    it('should invalidate fetchByIdRequestBodySchema with invalid UUID', (): void =>
    {
        const invalidData = { id: 'invalid-uuid' };

        const validationResult: ValidationResult = LocationMetricsDataValidator.validateFetchByIdRequestParams(invalidData);
        expect(validationResult.error).not.toBeNull();
        expect(validationResult.error.details[0].message).toContain('"location_id" is required');
    });

    it('should validate fetchByIdRequestBodySchema with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = LocationMetricsDataValidator.validateFetchByIdRequestParams(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate outputValidate with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = LocationMetricsDataValidator.outputValidate(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateFetchLocationMetricsForCompany with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = LocationMetricsDataValidator.validateFetchLocationMetricsForCompany(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateFetchLocationMetricsWithFilterQuery with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = LocationMetricsDataValidator.validateFetchLocationMetricsWithFilterQuery(validData);

        expect(validationResult).toBeDefined();
    });

    describe('outputArrayValidation', (): void =>
    {
        const outputData = {
            data: [createdLocationMetrics],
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

        it('validates an array of Location Metrics outputs', (): void =>
        {
            const result: ValidationResult = LocationDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid array data', (): void =>
        {
            const invalidData: { location_id: string; name: string }[] = [
                {
                    location_id: 'invalid-uuid',
                    name: 'John'
                }
            ];
            const result: ValidationResult = LocationDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain('must be of type object');
        });
    });

    describe('outputValidation', (): void =>
    {
        it('validates the output schema', (): void =>
        {
            const result: ValidationResult = LocationDataValidator.outputValidate(createdLocationMetrics);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = {
                location_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                name: 'John'
            };
            const result: ValidationResult = LocationDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'company_id');
        });
    });

    it("should validate fetch location metrics with params filter correctly", (): void =>
    {
        const result: ValidationResult = LocationMetricsDataValidator.validateFetchLocationMetricsWithFilterParams({
            id: createdLocationMetrics.location_id,
        });

        expect(result.error).toBeUndefined();
    });
});
