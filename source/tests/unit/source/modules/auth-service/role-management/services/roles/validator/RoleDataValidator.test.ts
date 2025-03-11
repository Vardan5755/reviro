import { RoleDataValidator } from "@modules/auth-service/role-management/services/roles/validator/RoleDataValidator";
import joi, { ValidationResult } from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const role = {
    name: "John",
    description: "Doe",
    permissions: [
        {
            permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "as"
        }
    ]
};

const data = {
    role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    name: "John",
    description: "Doe",
    is_editable: true,
    permissions: [
        {
            permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "as",
            is_editable: true,
            tag: "as",
            created_at: 0,
            updated_at: 0
        }
    ],
    created_at: 0,
    updated_at: 0
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("RoleDataValidator", (): void =>
{
    let result: ValidationResult;
    const validData = { id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c" };

    describe("validateCreateRequestBody", (): void =>
    {
        it("should validate a valid create request body", (): void =>
        {
            result = RoleDataValidator.validateCreateRequestBody(role);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = { ...role, name: undefined };
            result = RoleDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "name");
        });
    });

    describe("validateDeleteRequestBody", (): void =>
    {
        it("validates a valid delete request body", (): void =>
        {
            result = RoleDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void =>
        {
            const invalidData = { id: 555 };
            result = RoleDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void =>
    {
        it("validates the output schema", (): void =>
        {
            result = RoleDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = { group_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };
            result = RoleDataValidator.outputValidate(invalidData);
            expectValidationError(result, "role_id");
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
            result = RoleDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void =>
        {
            const invalidData: {
                group_id: string;
            }[] = [{ group_id: "invalid-uuid" }];
            result = RoleDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void =>
    {
        result = RoleDataValidator.validateFetchByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateUpdateRequestParams with valid data", (): void =>
    {
        result = RoleDataValidator.validateUpdateRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputAttributesValidate with valid data", (): void =>
    {
        result = RoleDataValidator.outputAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputSingleAttributesValidate with valid data", (): void =>
    {
        result = RoleDataValidator.outputSingleAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should invalidate fetchByIdRequestBodySchema with invalid UUID", (): void =>
    {
        const invalidData = { id: "invalid-uuid" };

        result = RoleDataValidator.validateFetchByIdRequestBody(invalidData);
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

        result = RoleDataValidator.validateUpdateRequestBody(validData);
        expect(result).toBeDefined();
    });
});
