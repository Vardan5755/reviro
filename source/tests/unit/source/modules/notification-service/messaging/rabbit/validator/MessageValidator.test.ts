import {
    Actions
} from '@modules/notification-service/messaging/rabbit/io/Actions';
import {
    MessageValidator
} from '@modules/notification-service/messaging/rabbit/validator/MessageValidator';
import {
    ReviewConstants
} from '@modules/review-service/services/io/ReviewConstants';
import { ValidationResult } from 'joi';

describe('MessageValidator', (): void =>
{
    describe('validateUpdateMetrics', (): void =>
    {
        it('should validate successfully with correct data', (): void =>
        {
            const validData = [
                {
                    review_id: 'b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba',
                    location_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                    company_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                    reviewer_id: 'b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba',
                    sentiment: ReviewConstants.GOOD,
                    source: ReviewConstants.GOOGLE,
                    first_name: 'John',
                    last_name: 'Doe',
                    author_url: 'http://example.com',
                    text: 'Great product!',
                    time: 1609459200000,
                    rating: 5,
                    review_hash: 'abc123',
                    reviewer: {
                        reviewer_id: 'b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba',
                        email: 'johndoe@example.com'
                    },
                    created_at: 1609459200000,
                    updated_at: 1609459200000
                }
            ];

            const result: ValidationResult = MessageValidator.validateUpdateMetrics(validData);
            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it('should return an error with missing required fields', (): void =>
        {
            const invalidData: Record<string, string>[] = [
                {
                    review_id: 'b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba',
                    location_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0'
                }
            ];

            const result: ValidationResult = MessageValidator.validateUpdateMetrics(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain('"[0].company_id" is required');
        });
    });

    describe('validateCreatePayment', (): void =>
    {
        it('should validate successfully with correct data', (): void =>
        {
            const validData = [
                {
                    action: Actions.CREATE_PAYMENT,
                    company_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                    customer_id: 'b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba',
                    location_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                    stripe_account: 'reviro',
                    name: 'John Doe',
                    stripe_customer_id: 'stripe_123',
                    phone: '1234567890',
                    first_name: 'John',
                    last_name: 'Doe',
                    email: 'johndoe@example.com',
                    periods: [
                        {
                            period: 'monthly',
                            price_id: 'price_123'
                        }
                    ],
                    subscription: {
                        subscription_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                        location_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                        customer_id: 'b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba',
                        duration: 12,
                        licence_fee: 123,
                        currency: 'USD',
                        price_id: 'price_123',
                        company_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                        licence_billing_cycle: 'monthly',
                        start_date: 1639420800000,
                        created_at: Date.now(),
                        updated_at: Date.now()
                    },
                    shipping: {
                        shipping_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                        location_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                        customer_id: 'b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba',
                        company_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0',
                        city: 'City',
                        street: 'street',
                        postcode: '12345',
                        country: 'Country',
                        created_at: Date.now(),
                        updated_at: Date.now()
                    }
                }
            ];

            const result: ValidationResult = MessageValidator.validateCreatePayment(validData);
            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it('should return an error with missing required fields', (): void =>
        {
            const invalidData: Record<string, string>[] = [
                {
                    action: Actions.CREATE_PAYMENT,
                    location_id: 'f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0'
                }
            ];

            const result: ValidationResult = MessageValidator.validateCreatePayment(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain('"[0].customer_id" is required');
        });
    });
});