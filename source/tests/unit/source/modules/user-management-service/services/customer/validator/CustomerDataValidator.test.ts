import {
    CustomerDataValidator
} from "@modules/user-service/services/customer/validator/CustomerDataValidator";
import {
    OnboardingStatuses
} from "@modules/user-service/services/io/ICustomer";
import { ValidationResult } from "joi";

jest.mock("@utils/validator/setupValidator", () => ({
    setupValidator: jest.fn((data: any, schema: any): any => schema.validate(data))
}));

const mockData = {
    first_name: "John",
    last_name: "Doe",
    image: "asdasmdkamsd",
    phone_number: "1234567890",
    onboarding_status: OnboardingStatuses.CREATED,
    email: "john.doe@example.com",
    gender: "Male",
    landline_number: "0987654321",
    source_of_client: "Referral",
    responsible_sales_agent: "Agent Smith",
    business_goals: [
        "Goal 1",
        "Goal 2"
    ],
    lead_id: "lead-123",
    is_active: true
};

const mockCustomerWithCompanies = {
    customer: {
        first_name: "John",
        last_name: "Doe",
        image: "asdasmdkamsd",
        phone_number: "1234567890",
        email: "john.doe@example.com",
        gender: "Male",
        landline_number: "0987654321",
        source_of_client: "Referral",
        responsible_sales_agent: "Agent Smith",
        business_goals: [
            "Goal 1",
            "Goal 2"
        ],
        lead_id: "lead-123"
    },
    companies: [
        {
            name: "John Doe Ltd",
            website: "https://johndoe.com",
            nature_of_business: "Software Development",
            size: "Medium",
            billing: {
                street: "123 Main St",
                city: "Yerevan",
                country: "Armenia",
                postcode: "0001",
                vat_number: ""
            },
            locations: [
                {
                    place_id: "place_123",
                    slug: "456-business-ave-new-york",
                    name: "John Doe Ltd",
                    heroboard_name: "John Doe",
                    shipping: {
                        street: "123 Main St",
                        city: "Yerevan",
                        country: "Armenia",
                        postcode: "0001"
                    },
                    address: "456 Secondary St"
                }
            ],
            subscription: {
                duration: "6 months",
                start_date: 1733490976943,
                licence_fee: "59.9",
                currency: "eur",
                price_id: "price_1PslAwEnVgHngFo4boijaEfN",
                licence_billing_cycle: "monthly"
            }
        }
    ]
};

const expectValidationError = (result: any, messageFragment: any): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("CustomerDataValidator", (): void =>
{
    describe("validateCreateRequestBody", (): void =>
    {
        it("validates a valid create request body", (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateCreateRequestBody(mockData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = { ...mockData, first_name: undefined };
            const result: ValidationResult = CustomerDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "first_name");
        });
    });

    describe("validateOnboardCustomerRequestBody", (): void =>
    {
        it("validates a valid onboard customer request body", (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateOnboardCustomerRequestBody(mockCustomerWithCompanies);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void =>
        {
            const invalidData = {
                ...mockCustomerWithCompanies,
                email: undefined
            };
            const result: ValidationResult = CustomerDataValidator.validateOnboardCustomerRequestBody(invalidData);
            expectValidationError(result, "email");
        });
    });

    describe("validateGetCustomerByEmailRequestBody", (): void =>
    {
        it("validates a valid request body", (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateGetCustomerByEmailRequestBody({
                email: "john.doe@example.com"
            });
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid email format", (): void =>
        {
            const invalidData = { email: "invalid-email" };
            const result: ValidationResult = CustomerDataValidator.validateGetCustomerByEmailRequestBody(invalidData);
            expectValidationError(result, "email");
        });
    });

    describe("validateDeleteRequestBody", (): void =>
    {
        const validData = { id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };

        it("validates a valid delete request body", (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid UUID", (): void =>
        {
            const invalidData = { id: "invalid-uuid" };
            const result: ValidationResult = CustomerDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void =>
    {
        const outputData = {
            ...mockData,
            customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            created_at: Date.now(),
            updated_at: Date.now()
        };

        it("validates the output schema", (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.outputValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void =>
        {
            const invalidData = {
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                first_name: "John"
            };
            const result: ValidationResult = CustomerDataValidator.outputValidate(invalidData);
            expectValidationError(result, "phone_number");
        });
    });

    describe("outputArrayValidation", (): void =>
    {
        const outputData = {
            data: [
                {
                    ...mockData,
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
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
        };

        it("validates an array of customer outputs", (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void =>
        {
            const invalidData = [
                {
                    customer_id: "invalid-uuid",
                    first_name: "John"
                }
            ];
            const result: ValidationResult = CustomerDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });
});
