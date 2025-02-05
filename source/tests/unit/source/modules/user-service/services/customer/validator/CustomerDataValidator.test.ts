import {
    CustomerDataValidator
} from '@modules/user-service/services/customer/validator/CustomerDataValidator';
import {
    OnboardingStatuses
} from '@modules/user-service/services/io/ICustomer';
import { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: jest.fn((data: any, schema: any): any => schema.validate(data))
}));

const mockData = {
    first_name: 'John',
    last_name: 'Doe',
    image: 'asdasmdkamsd',
    stripe_account: 'reviro',
    phone_number: '1234567890',
    onboarding_status: OnboardingStatuses.CREATED,
    source_of_client: 'reviro',
    email: 'john.doe@example.com',
    gender: 'Male',
    landline_number: '0987654321',
    responsible_sales_agent: 'Agent Smith',
    business_goals: [
        'Goal 1',
        'Goal 2'
    ],
    lead_id: 'lead-123',
    is_self_onboarded: true
};

const mockCustomerWithCompanies = {
    customer: {
        first_name: 'John',
        last_name: 'Doe',
        image: 'asdasmdkamsd',
        stripe_account: 'reviro',
        phone_number: '1234567890',
        email: 'john.doe@example.com',
        source_of_client: 'reviro',
        gender: 'Male',
        landline_number: '0987654321',
        responsible_sales_agent: 'Agent Smith',
        business_goals: [
            'Goal 1',
            'Goal 2'
        ],
        lead_id: 'lead-123'
    },
    companies: [
        {
            name: 'John Doe Ltd',
            website: 'https://johndoe.com',
            nature_of_business: 'Software Development',
            size: 'Medium',
            billing: {
                street: '123 Main St',
                city: 'Yerevan',
                country: 'Armenia',
                postcode: '0001',
                vat_number: ''
            },
            locations: [
                {
                    place_id: 'place_123',
                    slug: '456-business-ave-new-york',
                    name: 'John Doe Ltd',
                    heroboard_name: 'John Doe',
                    shipping: {
                        street: '123 Main St',
                        city: 'Yerevan',
                        country: 'Armenia',
                        postcode: '0001'
                    },
                    address: '456 Secondary St'
                }
            ],
            subscription: {
                duration: 6,
                start_date: 1733490976943,
                licence_fee: '59.9',
                currency: 'eur',
                price_id: 'price_1PslAwEnVgHngFo4boijaEfN',
                licence_billing_cycle: 'monthly'
            }
        }
    ]
};

const expectValidationError = (result: any, messageFragment: any): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('CustomerDataValidator', (): void =>
{
    describe('validateCreateRequestBody', (): void =>
    {
        it('validates a valid create request body', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateCreateRequestBody(mockData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...mockData, first_name: undefined };
            const result: ValidationResult = CustomerDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, 'first_name');
        });
    });

    describe('validateOnboardCustomerRequestBody', (): void =>
    {
        it('validates a valid onboard customer request body', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateOnboardCustomerRequestBody(mockCustomerWithCompanies);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = {
                ...mockCustomerWithCompanies,
                email: undefined
            };
            const result: ValidationResult = CustomerDataValidator.validateOnboardCustomerRequestBody(invalidData);
            expectValidationError(result, 'email');
        });
    });

    describe('validateGetCustomerByEmailRequestBody', (): void =>
    {
        it('validates a valid request body', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateGetCustomerByEmailRequestBody({
                email: 'john.doe@example.com'
            });
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid email format', (): void =>
        {
            const invalidData = { email: 'invalid-email' };
            const result: ValidationResult = CustomerDataValidator.validateGetCustomerByEmailRequestBody(invalidData);
            expectValidationError(result, 'email');
        });
    });

    describe('validateDeleteRequestBody', (): void =>
    {
        const validData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };

        it('validates a valid delete request body', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid UUID', (): void =>
        {
            const invalidData = { id: 'invalid-uuid' };
            const result: ValidationResult = CustomerDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('outputValidation', (): void =>
    {
        const outputData = {
            ...mockData,
            customer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
            created_at: Date.now(),
            updated_at: Date.now()
        };

        it('validates the output schema', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.outputValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = {
                customer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                first_name: 'John'
            };
            const result: ValidationResult = CustomerDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'phone_number');
        });
    });

    describe('validateFetchByIdRequestBody', (): void =>
    {
        const validData = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };

        it('validates a valid fetch by ID request body', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateFetchByIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = {};
            const result: ValidationResult = CustomerDataValidator.validateFetchByIdRequestBody(invalidData);
            expectValidationError(result, 'id');
        });

        it('returns an error for invalid UUID format', (): void =>
        {
            const invalidData = { id: 'invalid-uuid' };
            const result: ValidationResult = CustomerDataValidator.validateFetchByIdRequestBody(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('validateFetchCustomerByGoogleIdRequestBody', (): void =>
    {
        const validData = { google_id: '1234567890abcdef' };

        it('validates a valid fetch by Google ID request body', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing google_id field', (): void =>
        {
            const invalidData = {};
            const result: ValidationResult = CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody(invalidData);
            expectValidationError(result, 'google_id');
        });

        it('returns an error for invalid google_id format', (): void =>
        {
            const invalidData = { google_id: 12345 };
            const result: ValidationResult = CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody(invalidData);
            expectValidationError(result, 'google_id');
        });
    });

    describe('validateUpdateRequestBody', (): void =>
    {
        const validData = {
            first_name: 'John',
            last_name: 'Doe',
            phone_number: '1234567890',
            is_self_onboarded: true
        };

        it('validates a valid update request body', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateUpdateRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = { ...mockData };
            const result: ValidationResult = CustomerDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, 'stripe_account');
        });

        it('returns an error for invalid data types', (): void =>
        {
            const invalidData = { ...validData, phone_number: 12345 };
            const result: ValidationResult = CustomerDataValidator.validateUpdateRequestBody(invalidData);
            expectValidationError(result, 'phone_number');
        });
    });

    describe('validateUpdateRequestParams', (): void =>
    {
        const validParams = {
            id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd'
        };

        it('validates a valid update request parameter', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateUpdateRequestParams(validParams);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required parameter', (): void =>
        {
            const invalidParams = {};
            const result: ValidationResult = CustomerDataValidator.validateUpdateRequestParams(invalidParams);
            expectValidationError(result, 'id');
        });

        it('returns an error for invalid data type', (): void =>
        {
            const invalidParams = { id: 123 };
            const result: ValidationResult = CustomerDataValidator.validateUpdateRequestParams(invalidParams);
            expectValidationError(result, 'id');
        });

        it('returns an error for an empty parameter object', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateUpdateRequestParams({});
            expectValidationError(result, 'id');
        });
    });

    describe('validateSelfOnboardCustomerRequestBody', (): void =>
    {
        const validParams = {
            customer: {
                gender: 'male',
                first_name: 'John',
                last_name: 'Doe',
                phone_number: '1234567890',
                email:"test@example.com",
                stripe_account:"reviro",
            },
            companies:[{
                name:"Reviro",
            }]
        };

        it('validates a valid self onboard customer request body', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.validateSelfOnboardCustomerRequestBody(validParams);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing id field', (): void =>
        {
            const invalidData = {}; // Missing id
            const result: ValidationResult = CustomerDataValidator.validateSelfOnboardCustomerRequestBody(invalidData);
            expectValidationError(result, 'companies');
        });
    });


    describe('outputAttributesValidate', (): void =>
    {
        const validAttributes = {
            data: [{
                first_name: 'John',
                last_name: 'Doe',
                email: 'john.doe@example.com'
            }],
            pages: {
                current: 2,
                next: 2,
                prev: 1,
                hasNext: true,
                hasPrev: true,
                total_items: 20,
                total_pages: 4
            }
        };

        it('validates valid output attributes', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.outputAttributesValidate(validAttributes);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidAttributes = {
                ...validAttributes,
                first_name: undefined
            };
            const result: ValidationResult = CustomerDataValidator.outputAttributesValidate(invalidAttributes);
            expectValidationError(result, 'first_name');
        });

        it('returns an error for invalid data types', (): void =>
        {
            const invalidAttributes = { ...validAttributes, email: 12345 };
            const result: ValidationResult = CustomerDataValidator.outputAttributesValidate(invalidAttributes);
            expectValidationError(result, 'email');
        });

        it('returns an error for additional unexpected fields', (): void =>
        {
            const invalidAttributes = {
                ...validAttributes,
                extra_field: 'unexpected'
            };
            const result: ValidationResult = CustomerDataValidator.outputAttributesValidate(invalidAttributes);
            expectValidationError(result, 'extra_field');
        });
    });

    describe('outputSingleAttributesValidate', (): void =>
    {
        const validAttributes = {
            first_name: 'John',
            last_name: 'Doe',
            email: 'john.doe@example.com'
        };

        it('validates valid single attributes', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.outputSingleAttributesValidate(validAttributes);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid data types', (): void =>
        {
            const invalidAttributes = { ...validAttributes, email: 12345 };
            const result: ValidationResult = CustomerDataValidator.outputSingleAttributesValidate(invalidAttributes);
            expectValidationError(result, 'email');
        });

        it('returns an error for additional unexpected fields', (): void =>
        {
            const invalidAttributes = {
                ...validAttributes,
                extra_field: 'unexpected'
            };
            const result: ValidationResult = CustomerDataValidator.outputSingleAttributesValidate(invalidAttributes);
            expectValidationError(result, 'extra_field');
        });
    });

    describe('outputArrayValidation', (): void =>
    {
        const outputData = {
            data: [
                {
                    ...mockData,
                    customer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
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

        it('validates an array of customer outputs', (): void =>
        {
            const result: ValidationResult = CustomerDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid array data', (): void =>
        {
            const invalidData = [
                {
                    customer_id: 'invalid-uuid',
                    first_name: 'John'
                }
            ];
            const result: ValidationResult = CustomerDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain('must be of type object');
        });
    });
});
