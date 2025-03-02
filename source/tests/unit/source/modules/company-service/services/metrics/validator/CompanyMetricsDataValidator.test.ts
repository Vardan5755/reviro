import {
    CompanyDataValidator
} from "@modules/company-service/services/company/validator/CompanyDataValidator";
import {
    CompanyMetricsDataValidator
} from "@modules/company-service/services/metrics/validator/CompanyMetricsDataValidator";
import joi, { ValidationResult } from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const createdCompanyMetrics = {
    customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    name: "John",
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    stripe_account:"reviro",
    created_at: 1733555396353,
    updated_at: 1733555396353
};

const companyMetrics = {
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd"
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("CompanyMetricsDataValidator", (): void =>
{
    const validData = { id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c" };
    let result: ValidationResult;

    describe("validateCreateRequestBody", (): void =>
    {
        it("should validate a valid create request body", (): void =>
        {
            result = CompanyMetricsDataValidator.validateCreateRequestBody(companyMetrics);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = { ...companyMetrics, name: undefined };
            result = CompanyMetricsDataValidator.validateCreateRequestBody(invalidData);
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

        result = CompanyMetricsDataValidator.validateUpdateRequestBody(validData);
        expect(result).toBeDefined();
    });

    it("should invalidate fetchByIdRequestBodySchema with invalid UUID", (): void =>
    {
        const invalidData = { id: "invalid-uuid" };

        result = CompanyMetricsDataValidator.validateFetchByIdRequestBody(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"company_id\" is required");
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void =>
    {
        result = CompanyMetricsDataValidator.validateFetchByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateCustomerMetricsRequestParams with valid data", (): void =>
    {
        result = CompanyMetricsDataValidator.validateCustomerMetricsRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateCustomerMetricsRequestQuery with valid data", (): void =>
    {
        result = CompanyMetricsDataValidator.validateCustomerMetricsRequestQuery(validData);

        expect(result).toBeDefined();
    });

    describe("outputArrayValidation", (): void =>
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

        it("validates an array of Company Metrics outputs", (): void =>
        {
            result = CompanyDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void =>
        {
            const invalidData: {
                company_id: string;
                name: string;
            }[] = [{ company_id: "invalid-uuid", name: "John" }];
            result = CompanyDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    it("validates the output schema", (): void =>
    {
        result = CompanyMetricsDataValidator.outputValidate({
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            created_at: 1733555396353,
            updated_at: 1733555396353
        });
        expect(result.error).toBeUndefined();
    });

    it("should validate validateFetchCompanyMetricsWithFilterParams with valid data", (): void =>
    {
        const validData = { days: 1 };

        result = CompanyMetricsDataValidator["validateFetchCompanyMetricsWithFilterQuery"](validData);

        expect(result).toBeDefined();
    });

    describe("outputValidation", (): void =>
    {
        it("validates the output schema", (): void =>
        {
            result = CompanyDataValidator.outputValidate(createdCompanyMetrics);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = {
                company_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "John"
            };
            result = CompanyDataValidator.outputValidate(invalidData);
            expectValidationError(result, "customer_id");
        });
    });

    it("should validate fetch company metrics with filter correctly", (): void =>
    {
        result = CompanyMetricsDataValidator.validateFetchCompanyMetricsWithFilterParams({
            id: createdCompanyMetrics.company_id
        });

        expect(result.error).toBeUndefined();
    });
});
