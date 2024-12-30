import { MessageValidator } from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import { ValidationResult } from "joi";

describe("MessageValidator", (): void =>
{
    const invalidData = {
        reviewer_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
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
        const result: ValidationResult = MessageValidator.validateUpdateMetrics([
            {
                ...invalidData,
                review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                is_paid: false,
                source: "google",
                sentiment: "good"
            }
        ]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].location_id" is required/);
    });

    it("should return error for missing company_id", (): void =>
    {
        const result: ValidationResult = MessageValidator.validateUpdateMetrics([
            {
                ...invalidData,
                review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                is_paid: false,
                source: "google",
                sentiment: "good"
            }
        ]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].company_id" is required/);
    });

    it("should return error for invalid sentiment value", (): void =>
    {
        const result: ValidationResult = MessageValidator.validateUpdateMetrics([
            {
                ...invalidData,
                review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                is_paid: false,
                source: "google"
            }
        ]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].sentiment" is required/);
    });

    it("should return error for invalid source value", (): void =>
    {
        const result: ValidationResult = MessageValidator.validateUpdateMetrics([
            {
                ...invalidData,
                review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                is_paid: false,
                sentiment: "good"
            }
        ]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].source" is required/);
    });

    it("should return error for missing is_paid", (): void =>
    {
        const result: ValidationResult = MessageValidator.validateUpdateMetrics([
            {
                ...invalidData,
                review_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                source: "google",
                sentiment: "good"
            }
        ]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].is_paid" is required/);
    });

    it("should return error for invalid review_id type", (): void =>
    {
        const result: ValidationResult = MessageValidator.validateUpdateMetrics([
            {
                ...invalidData,
                review_id: 12345,
                location_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                company_id: "0fbd3393-5b97-45bc-9d4f-e50c085ff3ef",
                is_paid: false,
                source: "google",
                sentiment: "good"
            }
        ]);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"\[0].review_id" must be a string/);
    });
});
