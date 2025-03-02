import {
    LocationDataValidator
} from "@modules/location-service/services/location/validator/LocationDataValidator";
import {
    LocationMetricsDataValidator
} from "@modules/location-service/services/metrics/validator/LocationMetricsDataValidator";
import joi, { ValidationResult } from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const createdLocationMetrics = {
    customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    slug: "asdasdsdasdasd",
    name: "John",
    heroboard_name: "heroboard_name",
    is_initial_fetch:true,
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    created_at: 1733555396353,
    updated_at: 1733555396353
};

const locationMetrics = {
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd"
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("LocationMetricsDataValidator", (): void =>
{
    let result: ValidationResult;
    const validData = { id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c" };

    describe("validateCreateRequestBody", (): void =>
    {
        it("should validate a valid create request body", (): void =>
        {
            result = LocationMetricsDataValidator.validateCreateRequestBody(locationMetrics);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = { ...locationMetrics, name: undefined };
            result = LocationMetricsDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "name");
        });
    });

    it("should validate updateRequestBodySchema with valid data", (): void =>
    {
        const validData = {
            id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
            total_reviews: 2,
            total_good: 1,
            total_bad: 1,
            total_subscription_amount: 100,
            rating: 3
        };

        result = LocationMetricsDataValidator.validateUpdateRequestBody(validData);
        expect(result).toBeDefined();
    });

    it("should invalidate fetchByIdRequestBodySchema with invalid UUID", (): void =>
    {
        const invalidData = { id: "invalid-uuid" };

        result = LocationMetricsDataValidator.validateFetchByIdRequestParams(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"location_id\" is required");
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void =>
    {
        result = LocationMetricsDataValidator.validateFetchByIdRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputValidate with valid data", (): void =>
    {
        result = LocationMetricsDataValidator.outputValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateFetchLocationMetricsForCompany with valid data", (): void =>
    {
        result = LocationMetricsDataValidator.validateFetchLocationMetricsForCompany(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateFetchLocationMetricsWithFilterQuery with valid data", (): void =>
    {
        result = LocationMetricsDataValidator.validateFetchLocationMetricsWithFilterQuery(validData);

        expect(result).toBeDefined();
    });

    describe("outputArrayValidation", (): void =>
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

        it("validates an array of Location Metrics outputs", (): void =>
        {
            result = LocationDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void =>
        {
            const invalidData: { location_id: string; name: string }[] = [
                {
                    location_id: "invalid-uuid",
                    name: "John"
                }
            ];
            result = LocationDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    describe("outputValidation", (): void =>
    {
        it("validates the output schema", (): void =>
        {
            result = LocationDataValidator.outputValidate(createdLocationMetrics);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = {
                location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "John"
            };
            result = LocationDataValidator.outputValidate(invalidData);
            expectValidationError(result, "company_id");
        });
    });

    it("should validate fetch location metrics with params filter correctly", (): void =>
    {
        result = LocationMetricsDataValidator.validateFetchLocationMetricsWithFilterParams({
            id: createdLocationMetrics.location_id
        });

        expect(result.error).toBeUndefined();
    });
});
