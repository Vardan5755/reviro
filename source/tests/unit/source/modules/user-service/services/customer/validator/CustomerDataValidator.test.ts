import {CustomerDataValidator} from "@modules/user-service/services/customer/validator/CustomerDataValidator";
import {OnboardingStatuses} from "@modules/user-service/services/io/ICustomer";
import {ValidationResult} from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: jest.fn((data: any, schema: any): any => schema.validate(data))
}));

const mockData = {
    first_name: "John",
    last_name: "Doe",
    image: "asdasmdkamsd",
    stripe_account: "reviro",
    phone_number: "1234567890",
    title: "John Doe",
    customer_call_date: 123,
    onboarding_status: OnboardingStatuses.CREATED,
    source_of_client: "reviro",
    email: "john.doe@example.com",
    gender: "Male",
    landline_number: "0987654321",
    responsible_sales_agent: "Agent Smith",
    business_goals: [
        "Goal 1",
        "Goal 2"
    ],
    lead_id: "lead-123",
    is_self_onboarded: true
};

const solfOnboardData = {
    first_name: "John",
    last_name: "Doe",
    stripe_account: "reviro",
    phone_number: "1234567890",
    title: "John Doe",
    customer_call_date: 123,
    source_of_client: "reviro",
    email: "john.doe@example.com",
    gender: "Male",
    landline_number: "0987654321",
    responsible_sales_agent: "Agent Smith",
    lead_id: "lead-123",
    esign_template_id: "1234",
    business_goals: "123",
    company_name: "company",
    one_off_price_id: "123",
    location_count: 1,
    duration: 2,
    start_date: "2026",
    licence_fee: "59.9",
    currency: "usd",
    price_id: "123",
    licence_billing_cycle: "monthly",
    monthly_price_id: "1234"
};
const mockCustomerWithCompanies = {
    customer: {
        first_name: "John",
        last_name: "Doe",
        image: "asdasmdkamsd",
        stripe_account: "reviro",
        title: "John Doe",
        customer_call_date: 123,
        phone_number: "1234567890",
        email: "john.doe@example.com",
        source_of_client: "reviro",
        gender: "Male",
        landline_number: "0987654321",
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
                duration: 6,
                start_date: 1733490976943,
                licence_fee: "59.9",
                currency: "eur",
                price_id: "price_1PslAwEnVgHngFo4boijaEfN",
                licence_billing_cycle: "monthly"
            }
        }
    ]
};

const mockSelfSignUp = {
    customer: {
        first_name: "John",
        last_name: "Doe",
        image: "asdasmdkamsd",
        stripe_account: "reviro",
        title: "John Doe",
        customer_call_date: 123,
        phone_number: "1234567890",
        email: "john.doe@example.com",
        source_of_client: "reviro",
        gender: "Male",
        landline_number: "0987654321",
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
            size: "Medium",
            locations: [
                {
                    place_id: "place_123",
                    slug: "456-business-ave-new-york",
                    name: "John Doe Ltd",
                    heroboard_name: "John Doe",
                    address: "456 Secondary St"
                }
            ],
            subscription: {
                start_date: 1733490976943,
                licence_fee: "59.9",
                currency: "eur",
                price_id: "price_1PslAwEnVgHngFo4boijaEfN",
                licence_billing_cycle: "monthly"
            }
        }
    ]
};

const expectValidationError = (result: any, messageFragment: any): void => {
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("CustomerDataValidator", (): void => {
    let result: ValidationResult;
    const invalidData = {};
    const validData = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd"};
    const validCustomerData = {
        first_name: "John",
        last_name: "Doe",
        phone_number: "1234567890",
        is_self_onboarded: true
    };
    const pages = {
        current: 2,
        next: 2,
        prev: 1,
        hasNext: true,
        hasPrev: true,
        total_items: 20,
        total_pages: 4
    };

    describe("validateCreateRequestBody", (): void => {
        it("validates a valid create request body", (): void => {
            result = CustomerDataValidator.validateCreateRequestBody(mockData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void => {
            const invalidData = {...mockData, first_name: undefined};
            result = CustomerDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "first_name");
        });
    });

    describe("validateBuildSelfOnboardingURLRequestBody", (): void => {
        it("validates a valid create request body", (): void => {
            result = CustomerDataValidator.validateBuildSelfOnboardingURLRequestBody(solfOnboardData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void => {
            const invalidData = {...mockData, first_name: undefined};
            result = CustomerDataValidator.validateBuildSelfOnboardingURLRequestBody(invalidData);
            expectValidationError(result, "first_name");
        });
    });

    describe("validateOnboardCustomerRequestBody", (): void => {
        it("validates a valid onboard customer request body", (): void => {
            result = CustomerDataValidator.validateOnboardCustomerRequestBody(mockCustomerWithCompanies);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void => {
            const invalidData = {
                ...mockCustomerWithCompanies,
                email: undefined
            };
            result = CustomerDataValidator.validateOnboardCustomerRequestBody(invalidData);
            expectValidationError(result, "email");
        });
    });

    describe("validateGetCustomerByEmailRequestBody", (): void => {
        it("validates a valid request body", (): void => {
            result = CustomerDataValidator.validateGetCustomerByEmailRequestBody({
                email: "john.doe@example.com"
            });
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid email format", (): void => {
            const invalidData = {email: "invalid-email"};
            result = CustomerDataValidator.validateGetCustomerByEmailRequestBody(invalidData);
            expectValidationError(result, "email");
        });
    });

    describe("validateDeleteRequestBody", (): void => {
        it("validates a valid delete request body", (): void => {
            result = CustomerDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid UUID", (): void => {
            const invalidData = {id: "invalid-uuid"};
            result = CustomerDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void => {
        const outputData = {
            ...mockData,
            customer_short_id: "123",
            customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            created_at: Date.now(),
            updated_at: Date.now()
        };

        it("validates the output schema", (): void => {
            result = CustomerDataValidator.outputValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void => {
            const invalidData = {
                customer_short_id: "123",
                customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_call_date: 123,
                first_name: "John"
            };
            result = CustomerDataValidator.outputValidate(invalidData);
            expectValidationError(result, "email");
        });
    });

    describe("validateFetchByIdRequestBody", (): void => {
        it("validates a valid fetch by ID request body", (): void => {
            result = CustomerDataValidator.validateFetchByIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void => {
            result = CustomerDataValidator.validateFetchByIdRequestBody(invalidData);
            expectValidationError(result, "id");
        });

        it("returns an error for invalid UUID format", (): void => {
            const invalidData = {id: "invalid-uuid"};
            result = CustomerDataValidator.validateFetchByIdRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("validateFetchCustomerByGoogleIdRequestBody", (): void => {
        const validData = {google_id: "1234567890abcdef"};

        it("validates a valid fetch by Google ID request body", (): void => {
            result = CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing google_id field", (): void => {
            result = CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody(invalidData);
            expectValidationError(result, "google_id");
        });

        it("returns an error for invalid google_id format", (): void => {
            result = CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody(invalidData);
            expectValidationError(result, "google_id");
        });
    });

    describe("validateUpdateRequestBody", (): void => {
        it("validates a valid update request body", (): void => {
            result = CustomerDataValidator.validateUpdateRequestBody(validCustomerData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void => {
            const invalidData = {...mockData};
            result = CustomerDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, "stripe_account");
        });

        it("returns an error for invalid data types", (): void => {
            const invalidData = {...validData, phone_number: 12345};
            result = CustomerDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, "phone_number");
        });
    });

    describe("validateUpdateRequestParams", (): void => {
        it("validates a valid update request parameter", (): void => {
            result = CustomerDataValidator.validateUpdateRequestParams(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required parameter", (): void => {
            result = CustomerDataValidator.validateUpdateRequestParams(invalidData);
            expectValidationError(result, "id");
        });

        it("returns an error for invalid data type", (): void => {
            const invalidParams = {id: 123};
            result = CustomerDataValidator.validateUpdateRequestParams(invalidParams);
            expectValidationError(result, "id");
        });

        it("returns an error for an empty parameter object", (): void => {
            result = CustomerDataValidator.validateUpdateRequestParams({});
            expectValidationError(result, "id");
        });
    });

    describe("validateSelfOnboardCustomerRequestBody", (): void => {
        const validParams = {
            customer: {
                gender: "male",
                first_name: "John",
                last_name: "Doe",
                customer_call_date: 123,
                phone_number: "1234567890",
                email: "test@example.com",
                stripe_account: "reviro"
            },
            companies: [
                {
                    name: "Reviro"
                }
            ]
        };

        it("validates a valid self onboard customer request body", (): void => {
            result = CustomerDataValidator.validateSelfOnboardCustomerRequestBody(validParams);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing id field", (): void => {
            result = CustomerDataValidator.validateSelfOnboardCustomerRequestBody(invalidData);
            expectValidationError(result, "companies");
        });
    });

    describe("outputAttributesValidate", (): void => {
        const validAttributes = {
            data: [validCustomerData],
            pages: pages
        };

        it("validates valid output attributes", (): void => {
            result = CustomerDataValidator.outputAttributesValidate(validAttributes);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void => {
            const invalidAttributes = {
                ...validAttributes,
                first_name: undefined
            };
            result = CustomerDataValidator.outputAttributesValidate(invalidAttributes);
            expectValidationError(result, "first_name");
        });

        it("returns an error for invalid data types", (): void => {
            const invalidAttributes = {...validAttributes, email: 12345};
            result = CustomerDataValidator.outputAttributesValidate(invalidAttributes);
            expectValidationError(result, "email");
        });

        it("returns an error for additional unexpected fields", (): void => {
            const invalidAttributes = {
                ...validAttributes,
                extra_field: "unexpected"
            };
            result = CustomerDataValidator.outputAttributesValidate(invalidAttributes);
            expectValidationError(result, "extra_field");
        });
    });

    describe("outputSingleAttributesValidate", (): void => {
        it("validates valid single attributes", (): void => {
            result = CustomerDataValidator.outputSingleAttributesValidate(validCustomerData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid data types", (): void => {
            const invalidAttributes = {...validCustomerData, email: 12345};
            result = CustomerDataValidator.outputSingleAttributesValidate(invalidAttributes);
            expectValidationError(result, "email");
        });

        it("returns an error for additional unexpected fields", (): void => {
            const invalidAttributes = {
                ...validCustomerData,
                extra_field: "unexpected"
            };
            result = CustomerDataValidator.outputSingleAttributesValidate(invalidAttributes);
            expectValidationError(result, "extra_field");
        });
    });

    describe("validateOnboardingURLOutput", (): void => {
        it("validates an array of customer outputs", (): void => {
            result = CustomerDataValidator.validateOnboardingURLOutput({self_onboarding_url: "as"});
            expect(result.error).toBeUndefined();
        });
    });

    describe("validateSignupCustomerRequestBody", (): void => {
        it("validates an array of customer outputs", (): void => {
            result = CustomerDataValidator.validateSignupCustomerRequestBody(mockSelfSignUp);
            expect(result.error).toBeUndefined();
        });
    });

    describe("outputArrayValidation", (): void => {
        const outputData = {
            data: [
                {
                    ...mockData,
                    customer_short_id: "123",
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    created_at: Date.now(),
                    updated_at: Date.now()
                }
            ],
            pages: pages
        };

        it("validates an array of customer outputs", (): void => {
            result = CustomerDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void => {
            const invalidData = [
                {
                    customer_id: "invalid-uuid",
                    first_name: "John"
                }
            ];
            result = CustomerDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });
});
