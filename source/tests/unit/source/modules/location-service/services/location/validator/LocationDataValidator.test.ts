import {
    LocationDataValidator
} from "@modules/location-service/services/location/validator/LocationDataValidator";
import joi, { ValidationResult } from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const location = {
    slug: "slug123",
    is_heroboard_active: true,
    image: "image_url",
    name: "name123",
    is_initial_fetch: true,
    heroboard_name: "heroboard_name",
    shipping: {
        street: "street",
        city: "city",
        country: "country",
        postcode: "postcode"
    }
};

const data = {
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    place_id: "place123",
    is_initial_fetch: true,
    slug: "slug123",
    name: "name123",
    heroboard_name: "heroboard_name",
    is_heroboard_active: true,
    image: "image_url",
    created_at: Date.now(),
    updated_at: Date.now()
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("LocationDataValidator", (): void =>
{
    const validData = { id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };
    let result: ValidationResult;
    describe("validateCreateRequestBody", (): void =>
    {
        it("should validate a valid create request body", (): void =>
        {
            result = LocationDataValidator.validateCreateRequestBody(location);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = { ...location, name: undefined };
            result = LocationDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "name");
        });
    });

    describe("validateDeleteRequestBody", (): void =>
    {
        it("validates a valid delete request body", (): void =>
        {
            result = LocationDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void =>
        {
            const invalidData = { id: 555 };
            result = LocationDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void =>
    {
        it("validates the output schema", (): void =>
        {
            result = LocationDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = { location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };
            result = LocationDataValidator.outputValidate(invalidData);
            expectValidationError(result, "company_id");
        });
    });

    describe("outputArrayValidation", (): void =>
    {
        const outputData = {
            data: [data],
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
            result = LocationDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void =>
        {
            const invalidData: {
                location_id: string;
            }[] = [{ location_id: "invalid-uuid" }];
            result = LocationDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void =>
    {
        result = LocationDataValidator.validateFetchByIdRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateBulkCreateRequestBody with valid data", (): void =>
    {
        result = LocationDataValidator.validateBulkCreateRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateUpdateRequestParams with valid data", (): void =>
    {
        result = LocationDataValidator.validateUpdateRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputBulkValidate with valid data", (): void =>
    {
        result = LocationDataValidator.outputBulkValidate([validData]);

        expect(result).toBeDefined();
    });

    it("should validate outputArrayAttributesValidate with valid data", (): void =>
    {
        result = LocationDataValidator.outputArrayAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputAttributesValidate with valid data", (): void =>
    {
        result = LocationDataValidator.outputAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateBulkCreateSelfRequestBody with valid data", (): void =>
    {
        result = LocationDataValidator.validateBulkCreateSelfRequestBody(validData);

        expect(result).toBeDefined();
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

        result = LocationDataValidator.validateUpdateRequestBody(validData);
        expect(result).toBeDefined();
    });
});
