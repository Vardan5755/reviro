import {
    MessageValidator
} from "@modules/notification-management-service/messaging/rabbit/validator/MessageValidator";
import { ValidationResult } from "joi";

describe.skip("MessageValidator", (): void =>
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

    it("should return error for missing transport_id", (): void =>
    {
        const invalidData = {
            route_id: "67890",
            lat: 37.7749,
            lon: -122.4194,
            timestamp: 1633024800
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics(invalidData);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"transport_id" is required/);
    });

    it("should return error for missing route_id", (): void =>
    {
        const invalidData = {
            transport_id: "12345",
            lat: 37.7749,
            lon: -122.4194,
            timestamp: 1633024800
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics(invalidData);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"route_id" is required/);
    });

    it("should return error for invalid lat type", (): void =>
    {
        const invalidData = {
            transport_id: "12345",
            route_id: "67890",
            lat: "invalid_lat",
            lon: -122.4194,
            timestamp: 1633024800
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics(invalidData);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"lat" must be a number/);
    });

    it("should return error for invalid lon type", (): void =>
    {
        const invalidData = {
            transport_id: "12345",
            route_id: "67890",
            lat: 37.7749,
            lon: "invalid_lon",
            timestamp: 1633024800
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics(invalidData);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"lon" must be a number/);
    });

    it("should return error for missing timestamp", (): void =>
    {
        const invalidData = {
            transport_id: "12345",
            route_id: "67890",
            lat: 37.7749,
            lon: -122.4194
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics(invalidData);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"timestamp" is required/);
    });

    it("should return error for invalid timestamp type", (): void =>
    {
        const invalidData = {
            transport_id: "12345",
            route_id: "67890",
            lat: 37.7749,
            lon: -122.4194,
            timestamp: "invalid_timestamp"
        };

        const result: ValidationResult = MessageValidator.validateUpdateMetrics(invalidData);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"timestamp" must be a number/);
    });
});
