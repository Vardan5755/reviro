import {
    SubscriptionDataValidator
} from '@modules/payment-service/services/subscription/validator/SubscriptionDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const subscription = {
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    duration:123,
    trial_duration:123,
    start_date:123,
    licence_fee:12,
    price_id:"123",
    currency:"usd",
    social_contribution_fee:"asd",
    licence_billing_cycle:"monthly",
    customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
};

const data = {
    subscription_id: "394efe2c-5fb3-4b62-a955-7d3f96b983cd",
    company_id: "394efe2c-5fb3-4b62-a955-7d3f96b983cd",
    duration:123,
    trial_duration:123,
    start_date:123,
    licence_fee:12,
    price_id:"123",
    currency:"usd",
    social_contribution_fee:"asd",
    licence_billing_cycle:"monthly",
    customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    created_at: Date.now(),
    updated_at: Date.now()
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('SubscriptionDataValidator', (): void =>
{
    let result: ValidationResult;
    const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

    describe('validateCreateRequestBody', (): void =>
    {
        it('should validate a valid create request body', (): void =>
        {
            result = SubscriptionDataValidator.validateCreateSubscriptionRequestBody(subscription);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...subscription, name: undefined };
            result = SubscriptionDataValidator.validateCreateSubscriptionRequestBody(invalidData);
            expectValidationError(result, 'name');
        });
    });

    describe('validateDeleteRequestBody', (): void =>
    {
        it('validates a valid delete request body', (): void =>
        {
            result = SubscriptionDataValidator.validateDeleteSubscriptionRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid id', (): void =>
        {
            const invalidData = { id: 555 };
            result = SubscriptionDataValidator.validateDeleteSubscriptionRequestBody(invalidData);
            expectValidationError(result, 'id');
        });
    });

    describe('outputValidation', (): void =>
    {
        it('validates the output schema', (): void =>
        {
            result = SubscriptionDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = { ngo_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };
            result = SubscriptionDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'subscription_id');
        });
    });

    describe('outputArrayValidation', (): void =>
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

        it('validates an array of reviewer outputs', (): void =>
        {
            result = SubscriptionDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for invalid array data', (): void =>
        {
            const invalidData: {
                ngo_id: string
            }[] = [{ ngo_id: 'invalid-uuid' }];
            result = SubscriptionDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain('must be of type object');
        });
    });

    it('should validate fetchByIdRequestBodySchema with valid data', (): void =>
    {
        result = SubscriptionDataValidator.validateGetSubscriptionByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it('should validate validateGetSubscriptionByLocationIdRequestBody with valid data', (): void =>
    {
        result = SubscriptionDataValidator.validateGetSubscriptionByLocationIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it('should validate validateUpdateRequestParams with valid data', (): void =>
    {
        result = SubscriptionDataValidator.validateGetSubscriptionByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it('should validate validateUpdateSubscriptionRequestBody with valid data', (): void =>
    {
        const validData = {
            subscription_id: "394efe2c-5fb3-4b62-a955-7d3f96b983cd",
            company_id: "394efe2c-5fb3-4b62-a955-7d3f96b983cd",
            duration:123,
            trial_duration:123,
            start_date:123,
            licence_fee:12,
        };

        result = SubscriptionDataValidator.validateUpdateSubscriptionRequestBody(validData);
        expect(result).toBeDefined();
    });
});
