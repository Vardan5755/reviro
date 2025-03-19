import { UserDataValidator } from "@modules/user-service/services/user/validator/UserDataValidator";
import joi, { ValidationResult } from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const user = {
    first_name: "John",
    last_name: "Doe",
    is_active: true,
    email: "john.doe@example.com",
    is_editable: true,
    is_external: false,
    parent_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
    partner_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
    password: "password",
    google_id: "123",
    roles: [
        {
            role_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
            name: "read:user",
            is_editable: true,
            created_at: Date.now(),
            updated_at: Date.now(),
            permissions: [
                {
                    permission_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                    name: "read:user",
                    tag: "as",
                    is_editable: true,
                    created_at: Date.now(),
                    updated_at: Date.now()
                }
            ]
        }
    ]
};

const data = {
    first_name: "John",
    last_name: "Doe",
    is_active: true,
    is_editable: true,
    is_external: false,
    email: "john.doe@example.com",
    password: "password",
    google_id: "123",
    roles: [
        {
            role_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
            name: "read:user"
        }
    ]
};

const expectValidationError = (result: any, messageFragment: any): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("UserDataValidator", (): void =>
{
    let result: ValidationResult;
    const validData = { id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };
    const invalidData = {};

    describe("validateCreateRequestBody", (): void =>
    {
        it("should validate a valid create request body", (): void =>
        {
            result = UserDataValidator.validateCreateRequestBody(data);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = { ...user, first_name: undefined };
            result = UserDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "first_name");
        });
    });

    describe("validateGetUserByEmailRequestBody", (): void =>
    {
        it("validates a valid request body", (): void =>
        {
            result = UserDataValidator.validateFetchUserByEmailRequestBody({
                email: "john.doe@example.com"
            });
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid email format", (): void =>
        {
            const invalidData = { email: "invalid-email" };
            result = UserDataValidator.validateFetchUserByEmailRequestBody(invalidData);
            expectValidationError(result, "email");
        });
    });

    describe("validateDeleteRequestBody", (): void =>
    {
        it("validates a valid delete request body", (): void =>
        {
            result = UserDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void =>
        {
            const invalidData = { id: 555 };
            result = UserDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void =>
    {
        const outputData = {
            ...user,
            user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            created_at: Date.now(),
            updated_at: Date.now()
        };

        it("validates the output schema", (): void =>
        {
            result = UserDataValidator.outputValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = {
                user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John"
            };
            result = UserDataValidator.outputValidate(invalidData);
            expectValidationError(result, "last_name");
        });
    });

    describe("validateFetchUserByGoogleIdRequestBody", (): void =>
    {
        it("validates a valid Google ID request body", (): void =>
        {
            const validData = { google_id: "123" };
            result = UserDataValidator.validateFetchUserByGoogleIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing google_id field", (): void =>
        {
            result = UserDataValidator.validateFetchUserByGoogleIdRequestBody(invalidData);
            expectValidationError(result, "google_id");
        });
    });

    describe("validateUpdateRequestBody", (): void =>
    {
        it("returns an error for invalid id format", (): void =>
        {
            const invalidData = { id: "invalid-id-format", first_name: "John", last_name: "Doe" };
            result = UserDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, "id");
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = { id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", first_name: "John" };
            result = UserDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("validateUpdateRequestParams", (): void =>
    {
        it("validates valid update request parameters", (): void =>
        {
            result = UserDataValidator.validateUpdateRequestParams(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing id parameter", (): void =>
        {
            result = UserDataValidator.validateUpdateRequestParams(invalidData);
            expectValidationError(result, "id");
        });

        it("returns an error for invalid id format", (): void =>
        {
            const invalidData = { id: "invalid-id-format" };
            result = UserDataValidator.validateUpdateRequestParams(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("validateFetchByIdRequestBody", (): void =>
    {
        it("validates a valid ID request body", (): void =>
        {
            result = UserDataValidator.validateFetchByIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing id field", (): void =>
        {
            result = UserDataValidator.validateFetchByIdRequestBody(invalidData);
            expectValidationError(result, "id");
        });

        it("returns an error for invalid id format", (): void =>
        {
            const invalidData = { id: "invalid-id-format" };
            result = UserDataValidator.validateFetchByIdRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputAttributesValidate", (): void =>
    {
        it("returns an error for invalid email format", (): void =>
        {
            const invalidData = {
                user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John",
                last_name: "Doe",
                email: "invalid-email"
            };
            result = UserDataValidator.outputAttributesValidate(invalidData);
            expectValidationError(result, "data");
        });
    });

    describe("outputSingleAttributesValidate", (): void =>
    {
        it("returns an error for invalid email format", (): void =>
        {
            const invalidData = {
                user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                google_id: "google-id-123",
                location_id: "381efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John",
                last_name: "Doe",
                gender: "male",
                title: "Mr",
                email: "invalid-email-format",
                profile_picture: "profile.jpg",
                locations: [null],
                reviews: [null],
                roles: ["user"],
                groups: ["group1"],
                created_at: 1633046400000,
                updated_at: 1633046400000
            };

            const result: ValidationResult = UserDataValidator.outputSingleAttributesValidate(invalidData);
            expectValidationError(result, "email");
        });

        it("returns no error for valid email format", (): void =>
        {
            const validData = {
                user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                google_id: "google-id-123",
                location_id: "381efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John",
                last_name: "Doe",
                gender: "male",
                title: "Mr",
                email: "johndoe@example.com",
                profile_picture: "profile.jpg",
                locations: [null],
                reviews: [null],
                roles: [
                    {
                        role_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                        name: "read:user",
                        is_editable: true,
                        permissions: [
                            {
                                permission_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                                name: "read:user",
                                is_editable: true,
                                tag: "as",
                                created_at: 1633046400000,
                                updated_at: 1633046400000
                            }
                        ],
                        created_at: 1633046400000,
                        updated_at: 1633046400000
                    }
                ],
                groups: [
                    {
                        group_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                        name: "read:user",
                        is_editable: true,
                        roles: [
                            {
                                role_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                                name: "read:user",
                                is_editable: true,
                                created_at: 1633046400000,
                                updated_at: 1633046400000,
                                permissions: [
                                    {
                                        permission_id: "5edd60da-5c0a-47ca-ad3f-10e30bdb02ee",
                                        name: "read:user",
                                        is_editable: true,
                                        tag: "as",
                                        created_at: 1633046400000,
                                        updated_at: 1633046400000
                                    }
                                ]
                            }
                        ],
                        created_at: 1633046400000,
                        updated_at: 1633046400000
                    }
                ],
                created_at: 1633046400000,
                updated_at: 1633046400000
            };

            const result: ValidationResult = UserDataValidator.outputSingleAttributesValidate(validData);

            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });
    });

    describe("outputArrayValidation", (): void =>
    {
        const outputData =
            {
                data: [
                    {
                        ...user,
                        user_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        created_at: Date.now(),
                        updated_at: Date.now()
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
            }
        ;

        it("validates an array of reviewer outputs", (): void =>
        {
            result = UserDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void =>
        {
            const invalidData: Record<string, string>[] = [
                {
                    user_id: "invalid-uuid",
                    first_name: "John"
                }
            ];
            result = UserDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });
});
