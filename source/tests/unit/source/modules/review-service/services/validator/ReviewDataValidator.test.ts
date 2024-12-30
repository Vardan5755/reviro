import { ReviewDataValidator } from "@modules/review-service/services/validator/ReviewDataValidator";
import joi, { ValidationResult } from "joi";

jest.mock("@utils/validator/setupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const review = {
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    reviewer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    review_hash: "asdasd",
    text: "ajksndkjasd",
    author_name: "Jon",
    author_url: "http://www.jon.org",
    rating: 4,
    time: 123123123123132,
    sentiment: "good",
    source: "google",
    is_paid: true
};

const data = {
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    reviewer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    review_hash: "asdasd",
    text: "ajksndkjasd",
    author_name: "Jon",
    author_url: "http://www.jon.org",
    rating: 4,
    time: 123123123123132,
    sentiment: "good",
    source: "google",
    is_paid: true,
    updated_at: Date.now(),
    created_at: Date.now()
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("ReviewDataValidator", (): void =>
{
    describe("validateCreateRequestBody", (): void =>
    {
        it("should validate a valid create request body", (): void =>
        {
            const result: ValidationResult = ReviewDataValidator.validateCreateRequestBody(review);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = { ...review, name: undefined };
            const result: ValidationResult = ReviewDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "name");
        });
    });

    describe("validateDeleteRequestBody", (): void =>
    {
        const validData = { id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };

        it("validates a valid delete request body", (): void =>
        {
            const result: ValidationResult = ReviewDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void =>
        {
            const invalidData = { id: 555 };
            const result: ValidationResult = ReviewDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("validateFetchByHeroboardIdRequestBody", (): void =>
    {
        const validData = { heroboard_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };

        it("validates a valid delete request body", (): void =>
        {
            const result: ValidationResult = ReviewDataValidator.validateFetchByHeroboardIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void =>
        {
            const invalidData = { id: 555 };
            const result: ValidationResult = ReviewDataValidator.validateFetchByHeroboardIdRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void =>
    {
        it("validates the output schema", (): void =>
        {
            const result: ValidationResult = ReviewDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = { review_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };
            const result: ValidationResult = ReviewDataValidator.outputValidate(invalidData);
            expectValidationError(result, "location_id");
        });
    });

    describe("outputArrayValidation", (): void =>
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

        it("validates an array of reviewer outputs", (): void =>
        {
            const result: ValidationResult = ReviewDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void =>
        {
            const invalidData: {
                review_id: string;
            }[] = [{ review_id: "invalid-uuid" }];
            const result: ValidationResult = ReviewDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void =>
    {
        const validData = { id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c" };

        const validationResult: ValidationResult = ReviewDataValidator.validateFetchByIdRequestBody(validData);

        expect(validationResult).toBeDefined();
    });

    it("should invalidate fetchByIdRequestBodySchema with invalid UUID", (): void =>
    {
        const invalidData = { id: "invalid-uuid" };

        const validationResult: ValidationResult = ReviewDataValidator.validateFetchByIdRequestBody(invalidData);
        expect(validationResult.error).not.toBeNull();
        expect(validationResult.error.details[0].message).toContain("\"id\" must be a valid GUID");
    });

    it("should validate updateRequestBodySchema with valid data", (): void =>
    {
        const validData = {
            id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
            name: "Updated Company Name",
            image: null,
            website: "http://newexample.com",
            nature_of_business: "Tech",
            size: "Medium",
            billing: {}
        };

        const validationResult: ValidationResult = ReviewDataValidator.validateUpdateRequestBody(validData);
        expect(validationResult).toBeDefined();
    });
});
