import { MessageValidator } from "@config/rabbit/validator/MessageValidator";
import { ValidationResult } from "joi";

describe("MessageValidator", (): void =>
{
    it("should validate successfully with valid data", (): void =>
    {
        const validData = {
            transport_id: "12345",
            route_id: "67890",
            lat: 37.7749,
            lon: -122.4194,
            timestamp: 1633024800
        };

        const result: ValidationResult = MessageValidator.validateUpdateTransportRequestBody(validData);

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

        const result: ValidationResult = MessageValidator.validateUpdateTransportRequestBody(invalidData);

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

        const result: ValidationResult = MessageValidator.validateUpdateTransportRequestBody(invalidData);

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

        const result: ValidationResult = MessageValidator.validateUpdateTransportRequestBody(invalidData);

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

        const result: ValidationResult = MessageValidator.validateUpdateTransportRequestBody(invalidData);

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

        const result: ValidationResult = MessageValidator.validateUpdateTransportRequestBody(invalidData);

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

        const result: ValidationResult = MessageValidator.validateUpdateTransportRequestBody(invalidData);

        expect(result.error).toBeDefined();
        expect(result.error?.details[0].message).toMatch(/"timestamp" must be a number/);
    });
});
