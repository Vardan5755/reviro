import { ValidationResult } from 'joi';
import {
    OutscraperWebhookDataValidator
} from 'source/modules/review-service/services/validator/OutscraperWebhookDataValidator';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: jest.fn((data: any, schema: any): any => schema.validate(data))
}));

describe('WebhookDataValidator', (): void =>
{
    describe('validateWebhookResponse', (): void =>
    {
        it('should validate successfully with correct data', (): void =>
        {
            const validData = {
                id: '123',
                user_id: 'user_456',
                status: 'SUCCESS',
                api_task: true,
                results_location: 'some/location',
                quota_usage: [
                    { product_name: 'Product A', quantity: 10 },
                    { product_name: 'Product B', quantity: 5 }
                ]
            };

            const result: ValidationResult = OutscraperWebhookDataValidator.validateWebhookResponse(validData);
            expect(result.error).toBeUndefined();
        });

        it('should return an error for missing required fields', (): void =>
        {
            const invalidData = {
                user_id: 'user_456',
                quota_usage: []
            };

            const result: ValidationResult = OutscraperWebhookDataValidator.validateWebhookResponse(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain('"id" is required');
        });

        it('should return an error for invalid field values', (): void =>
        {
            const invalidData = {
                id: '123',
                user_id: 'user_456',
                status: 'INVALID_STATUS',
                api_task: 'not_a_boolean',
                quota_usage: 'not_an_array'
            };

            const result: ValidationResult = OutscraperWebhookDataValidator.validateWebhookResponse(invalidData);
            expect(result.error).toBeDefined();
        });
    });

    describe('validateRequestReviewsResponse', (): void =>
    {
        it('should validate successfully with correct data', (): void =>
        {
            const validData = {
                id: '123',
                status: 'Success',
                data: [
                    {
                        name: 'Test Name',
                        full_address: '123 Test Street',
                        rating: 4.5,
                        reviews: 100,
                        reviews_data: [
                            {
                                google_id: 'g123',
                                author_link: 'http://example.com/author',
                                author_title: 'Author Name',
                                author_id: 'a123',
                                author_image: 'http://example.com/image.jpg',
                                review_text: 'Great place!',
                                review_link: 'http://example.com/review',
                                owner_answer: null,
                                owner_answer_timestamp: null,
                                owner_answer_timestamp_datetime_utc: null,
                                review_rating: 5,
                                review_timestamp: 1672531200,
                                review_datetime_utc: '2023-01-01T00:00:00Z',
                                review_likes: 10,
                                reviews_id: null
                            }
                        ],
                        google_id: 'g456',
                        place_id: 'p123',
                        reviews_link: 'http://example.com/reviews',
                        reviews_id: null,
                        location_link: 'http://example.com/location'
                    }
                ]
            };

            const result: ValidationResult = OutscraperWebhookDataValidator.validateRequestReviewsResponse(validData);
            expect(result.error).toBeUndefined();
        });

        it('should return an error for invalid field values', (): void =>
        {
            const invalidData = {
                id: '123',
                status: 'InvalidStatus',
                data: [
                    {
                        name: 'Test Name',
                        full_address: '123 Test Street',
                        rating: 10,
                        reviews: -1,
                        reviews_data: []
                    }
                ]
            };

            const result: ValidationResult = OutscraperWebhookDataValidator.validateRequestReviewsResponse(invalidData);
            expect(result.error).toBeDefined();
        });
    });
});
