import { GroupDataValidator } from "@modules/auth-service/role-management/services/groups/validator/GroupDataValidator";
import joi, { ValidationResult } from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const group = {
    name: "John",
    description: "Doe",
    label: "label",
    roles: [
        {
            role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "as"
        }
    ]
};

const data = {
    group_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    name: "John",
    description: "Doe",
    label: "label",
    is_editable: true,
    roles: [
        {
            role_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "as",
            is_editable: true,
            permissions: [
                {
                    permission_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    name: "permission",
                    tag: "as",
                    is_editable: true,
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

describe("GroupDataValidator", (): void =>
{
    let result: ValidationResult;
    const validData = { id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c" };

    describe("validateCreateRequestBody", (): void =>
    {
        it("should validate a valid create request body", (): void =>
        {
            result = GroupDataValidator.validateCreateRequestBody(group);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = { ...group, name: undefined };
            result = GroupDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "name");
        });
    });

    describe("validateDeleteRequestBody", (): void =>
    {
        it("validates a valid delete request body", (): void =>
        {
            result = GroupDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void =>
        {
            const invalidData = { id: 555 };
            result = GroupDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void =>
    {
        it("validates the output schema", (): void =>
        {
            result = GroupDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = { group_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };
            result = GroupDataValidator.outputValidate(invalidData);
            expectValidationError(result, "roles");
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
            result = GroupDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void =>
        {
            const invalidData: {
                group_id: string;
            }[] = [{ group_id: "invalid-uuid" }];
            result = GroupDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void =>
    {
        result = GroupDataValidator.validateFetchByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateUpdateRequestParams with valid data", (): void =>
    {
        result = GroupDataValidator.validateUpdateRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputAttributesValidate with valid data", (): void =>
    {
        result = GroupDataValidator.outputAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputSingleAttributesValidate with valid data", (): void =>
    {
        result = GroupDataValidator.outputSingleAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should invalidate fetchByIdRequestBodySchema with invalid UUID", (): void =>
    {
        const invalidData = { id: "invalid-uuid" };

        result = GroupDataValidator.validateFetchByIdRequestBody(invalidData);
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

        result = GroupDataValidator.validateUpdateRequestBody(validData);
        expect(result).toBeDefined();
    });
});
