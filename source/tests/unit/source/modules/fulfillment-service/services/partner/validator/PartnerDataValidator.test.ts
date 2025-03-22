import { PartnerDataValidator } from "@modules/fulfillment-service/services/partner/validator/PartnerDataValidator";
import joi, { ValidationResult } from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const partner = {
    name: "name",
    region: "region",
    status: "active",
    type: "Partner"
};

const data = {
    partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    name: "name",
    region: "region",
    status: "active",
    type: "Partner",
    users: [
        {
            user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            parent_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            first_name: "John",
            is_editable: false,
            last_name: "Doe",
            password: "12334",
            is_active: true,
            is_external: false,
            email: "john.doe@example.com",
            google_id: "123",
            roles: [
                {
                    role_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                    is_editable: false,
                    name: "read:user",
                    permissions: [
                        {
                            permission_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                            name: "read:user",
                            description: "read:user",
                            tag: "tag",
                            is_editable: false,
                            created_at: Date.now(),
                            updated_at: Date.now()
                        }
                    ],
                    created_at: Date.now(),
                    updated_at: Date.now()
                }
            ],
            groups: [
                {
                    group_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                    name: "read:user",
                    is_editable: false,
                    roles: [
                        {
                            role_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                            is_editable: false,
                            name: "read:user",
                            permissions: [
                                {
                                    permission_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                                    name: "read:user",
                                    description: "read:user",
                                    tag: "tag",
                                    is_editable: false,
                                    created_at: Date.now(),
                                    updated_at: Date.now()
                                }
                            ],
                            created_at: Date.now(),
                            updated_at: Date.now()
                        }
                    ],
                    created_at: Date.now(),
                    updated_at: Date.now()
                }
            ],
            created_at: Date.now(),
            updated_at: Date.now()
        }
    ],
    created_at: Date.now(),
    updated_at: Date.now()
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("PartnerDataValidator", (): void =>
{
    let result: ValidationResult;
    const validData = { id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c" };

    describe("validateCreateRequestBody", (): void =>
    {
        it("should validate a valid create request body", (): void =>
        {
            result = PartnerDataValidator.validateCreateRequestBody(partner);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = { ...partner, name: undefined };
            result = PartnerDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "name");
        });
    });

    describe("validateDeleteRequestBody", (): void =>
    {
        it("validates a valid delete request body", (): void =>
        {
            result = PartnerDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void =>
        {
            const invalidData = { id: 555 };
            result = PartnerDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void =>
    {
        it("validates the output schema", (): void =>
        {
            result = PartnerDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = { item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };
            result = PartnerDataValidator.outputValidate(invalidData);
            expectValidationError(result, "partner_id");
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
            result = PartnerDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void =>
        {
            const invalidData: {
                item_id: string;
            }[] = [{ item_id: "invalid-uuid" }];
            result = PartnerDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void =>
    {
        result = PartnerDataValidator.validateFetchByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateUpdateRequestParams with valid data", (): void =>
    {
        result = PartnerDataValidator.validateUpdateRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputSingleAttributesValidate with valid data", (): void =>
    {
        result = PartnerDataValidator.outputSingleAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputAttributesValidate with valid data", (): void =>
    {
        result = PartnerDataValidator.outputAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should invalidate fetchByIdRequestBodySchema with invalid UUID", (): void =>
    {
        const invalidData = { id: "invalid-uuid" };

        result = PartnerDataValidator.validateFetchByIdRequestBody(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"id\" must be a valid GUID");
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

        result = PartnerDataValidator.validateUpdateRequestBody(validData);
        expect(result).toBeDefined();
    });
});
