import { MessageValidator } from "@modules/notification-management-service/messaging/rabbit/validator/MessageValidator";
import { ValidationResult } from "joi";

describe("MessageValidator", (): void =>
{
    const validData = [
        {
            "review_id": "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            "location_id": "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            "company_id": "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            "reviewer_id": "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            "sentiment": "good",
            "source": "google",
            "author_name": "John Doe",
            "author_url": "https://example.com/johndoe",
            "text": "This is a great service. Highly recommended!",
            "time": 1733030400000,
            "rating": 5,
            "review_hash": "abc123hash",
            "reviewer": {
                "reviewer_id": "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                "email": "johndoe@example.com"
            },
            "is_paid": false,
            "created_at": 1733030400000,
            "updated_at": 1733030400000
        },
        {
            "review_id": null,
            "location_id": "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            "company_id": "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            "reviewer_id": "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            "sentiment": "bad",
            "source": "reviro",
            "author_name": "Jane Smith",
            "author_url": "https://example.com/janesmith",
            "text": "The service was not satisfactory.",
            "time": 1733031400000,
            "rating": 2,
            "review_hash": "def456hash",
            "reviewer": {
                "reviewer_id": "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                "email": "janesmith@example.com"
            },
            "is_paid": true,
            "created_at": null,
            "updated_at": null
        }
    ];

    it("should validate successfully with valid data", (): void =>
    {
        const result: ValidationResult = MessageValidator.validateUpdateMetrics(validData);

        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(validData);
    });

    it("should return error for missing location_id", (): void =>
    {
        const invalidData = {
            review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            reviewer_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            sentiment: "good",
            source: "google",
            author_name: "John Doe",
            author_url: "https://example.com/johndoe",
            text: "This is a great service. Highly recommended!",
            time: 1733030400000,
            rating: 5,
            review_hash: "abc123hash",
            reviewer: {
                reviewer_id: "98765",
                email: "johndoe@example.com"
            },
            is_paid: false,
            created_at: 1733030400000,
            updated_at: 1733030400000
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics([invalidData]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].location_id" is required/);
    });

    it("should return error for missing company_id", (): void =>
    {
        const invalidData = {
            review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            reviewer_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            sentiment: "good",
            source: "google",
            author_name: "John Doe",
            author_url: "https://example.com/johndoe",
            text: "This is a great service. Highly recommended!",
            time: 1733030400000,
            rating: 5,
            review_hash: "abc123hash",
            reviewer: {
                reviewer_id: "98765",
                email: "johndoe@example.com"
            },
            is_paid: false,
            created_at: 1733030400000,
            updated_at: 1733030400000
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics([invalidData]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].company_id" is required/);
    });

    it("should return error for invalid sentiment value", (): void =>
    {
        const invalidData = {
            review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            reviewer_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            sentiment: "excellent",
            source: "google",
            author_name: "John Doe",
            author_url: "https://example.com/johndoe",
            text: "This is a great service. Highly recommended!",
            time: 1733030400000,
            rating: 5,
            review_hash: "abc123hash",
            reviewer: {
                reviewer_id: "98765",
                email: "johndoe@example.com"
            },
            is_paid: false,
            created_at: 1733030400000,
            updated_at: 1733030400000
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics([invalidData]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].sentiment" must be one of/);
    });

    it("should return error for invalid source value", (): void =>
    {
        const invalidData = {
            review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            reviewer_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            sentiment: "good",
            source: "invalidsource",
            author_name: "John Doe",
            author_url: "https://example.com/johndoe",
            text: "This is a great service. Highly recommended!",
            time: 1733030400000,
            rating: 5,
            review_hash: "abc123hash",
            reviewer: {
                reviewer_id: "98765",
                email: "johndoe@example.com"
            },
            is_paid: false,
            created_at: 1733030400000,
            updated_at: 1733030400000
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics([invalidData]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].source" must be one of/);
    });

    it("should return error for missing is_paid", (): void =>
    {
        const invalidData = {
            review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            reviewer_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            sentiment: "good",
            source: "google",
            author_name: "John Doe",
            author_url: "https://example.com/johndoe",
            text: "This is a great service. Highly recommended!",
            time: 1733030400000,
            rating: 5,
            review_hash: "abc123hash",
            reviewer: {
                reviewer_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                email: "johndoe@example.com"
            },
            created_at: 1733030400000,
            updated_at: 1733030400000
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics([invalidData]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].is_paid" is required/);
    });

    it("should return error for invalid review_id type", (): void =>
    {
        const invalidData = {
            review_id: 12345,
            location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            reviewer_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
            sentiment: "good",
            source: "google",
            author_name: "John Doe",
            author_url: "https://example.com/johndoe",
            text: "This is a great service. Highly recommended!",
            time: 1733030400000,
            rating: 5,
            review_hash: "abc123hash",
            reviewer: {
                reviewer_id: "98765",
                email: "johndoe@example.com"
            },
            is_paid: false,
            created_at: 1733030400000,
            updated_at: 1733030400000
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics([invalidData]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].review_id" must be a string/);
    });
});
