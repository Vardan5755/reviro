import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {
    MessageValidator
} from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import {
    ReviewConstants
} from "@modules/review-service/services/io/ReviewConstants";
import { ValidationResult } from "joi";

describe("MessageValidator", (): void =>
{
    let result: ValidationResult;

    describe("validateUpdateMetrics", (): void =>
    {
        it("should validate successfully with correct data", (): void =>
        {
            const validData = [
                {
                    review_id: "b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba",
                    location_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0",
                    company_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0",
                    reviewer_id: "b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba",
                    sentiment: ReviewConstants.GOOD,
                    source: ReviewConstants.GOOGLE,
                    first_name: "John",
                    last_name: "Doe",
                    author_url: "http://example.com",
                    text: "Great product!",
                    time: 1609459200000,
                    rating: 5,
                    review_hash: "abc123",
                    reviewer: {
                        reviewer_id: "b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba",
                        email: "johndoe@example.com"
                    },
                    created_at: 1609459200000,
                    updated_at: 1609459200000
                }
            ];

            result = MessageValidator.validateUpdateMetrics(validData);
            expect(result.error).toBeUndefined();
        });

        it("should return an error with missing required fields", (): void =>
        {
            const invalidData: Record<string, string>[] = [
                {
                    review_id: "b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba",
                    location_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0"
                }
            ];

            result = MessageValidator.validateUpdateMetrics(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain("\"[0].company_id\" is required");
        });
    });

    describe("validateCreatePayment", (): void =>
    {
        it("should validate successfully with correct data", (): void =>
        {
            const validData = [
                {
                    company_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0",
                    customer_id: "b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba",
                    locationsCount:123,
                    stripe_account: "reviro",
                    name: "John Doe",
                    stripe_customer_id: "stripe_123",
                    phone: "1234567890",
                    first_name: "John",
                    last_name: "Doe",
                    email: "johndoe@example.com",
                    billing: {
                        billing_id: "87c207ae-6dad-4c8e-9921-e36ccc9ab12c",
                        company_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0",
                        customer_id: "b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba",
                        street: "123 Main St",
                        city: "Yerevan",
                        country: "Armenia",
                        postcode: "0001",
                        vat_number: "",
                        created_at: 1609459200000,
                        updated_at: 1609459200000
                    },
                    periods: [
                        {
                            period: "monthly",
                            amount:123
                        }
                    ],
                    subscription: {
                        subscription_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0",
                        customer_id: "b9a47d9d-90a7-4e77-bb4e-b0d86be5d0ba",
                        duration: 12,
                        licence_fee: 123,
                        currency: "USD",
                        price_id: "price_123",
                        company_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0",
                        licence_billing_cycle: "monthly",
                        start_date: 1639420800000,
                        created_at: Date.now(),
                        updated_at: Date.now()
                    }
                }
            ];

            result = MessageValidator.validateCreatePayment(validData);
            expect(result.error).toBeUndefined();
            expect(result.value).toMatchObject(validData);
        });

        it("should return an error with missing required fields", (): void =>
        {
            const invalidData: Record<string, string>[] = [
                {
                    action: Actions.CREATE_PAYMENT,
                    location_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0"
                }
            ];

            result = MessageValidator.validateCreatePayment(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain("\"[0].customer_id\" is required");
        });
    });

    describe("validateIncrementSubscriptionQuantity", (): void =>
    {
        it("should validate successfully with correct data", (): void =>
        {
            const validData = {
                company_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0",
                increment_by: 5
            };

            result = MessageValidator.validateIncrementSubscriptionQuantity(validData);
            expect(result.error).toBeUndefined();
        });

        it("should return an error when company_id is missing", (): void =>
        {
            const invalidData = {
                increment_by: 5
            };

            result = MessageValidator.validateIncrementSubscriptionQuantity(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain("\"company_id\" is required");
        });

        it("should return an error when increment_by is missing", (): void =>
        {
            const invalidData = {
                company_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0"
            };

            result = MessageValidator.validateIncrementSubscriptionQuantity(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain("\"increment_by\" is required");
        });

        it("should return an error when company_id is not a valid UUID", (): void =>
        {
            const invalidData = {
                company_id: "invalid-uuid",
                increment_by: 5
            };

            result = MessageValidator.validateIncrementSubscriptionQuantity(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain("\"company_id\" must be a valid GUID");
        });

        it("should return an error when increment_by is not a number", (): void =>
        {
            const invalidData = {
                company_id: "f53f7d2b-47d9-4f34-b2e2-e6fa350aa9b0",
                increment_by: "five"
            };

            result = MessageValidator.validateIncrementSubscriptionQuantity(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain("\"increment_by\" must be a number");
        });
    });

    describe("validateBaseEvent", (): void =>
    {
        it("should validate successfully with correct data", (): void =>
        {
            const validData = {
                eventName: Actions.CREATE_PAYMENT,
                eventData: { key: "value" }
            };

            result = MessageValidator.validateBaseEvent(validData);
            expect(result.error).toBeUndefined();
        });

        it("should return an error when eventName is missing", (): void =>
        {
            const invalidData = {
                eventData: { key: "value" }
            };

            result = MessageValidator.validateBaseEvent(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain("\"eventName\" is required");
        });

        it("should return an error when eventData is missing", (): void =>
        {
            const invalidData = {
                eventName: Actions.CREATE_PAYMENT
            };

            result = MessageValidator.validateBaseEvent(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain("\"eventData\" is required");
        });

        it("should return an error when eventName is not a valid action", (): void =>
        {
            const invalidData = {
                eventName: "INVALID_ACTION",
                eventData: { key: "value" }
            };

            result = MessageValidator.validateBaseEvent(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error?.details[0].message).toContain("\"eventName\" must be one of");
        });

        it("should allow any type of eventData", (): void =>
        {
            const validData = [
                { eventName: Actions.CREATE_PAYMENT, eventData: null },
                { eventName: Actions.CREATE_PAYMENT, eventData: "string" },
                { eventName: Actions.CREATE_PAYMENT, eventData: 123 },
                { eventName: Actions.CREATE_PAYMENT, eventData: { key: "value" } },
                { eventName: Actions.CREATE_PAYMENT, eventData: [
                    1,
                    2,
                    3
                ] }
            ];

            validData.forEach(data =>
            {
                result = MessageValidator.validateBaseEvent(data);
                expect(result.error).toBeUndefined();
            });
        });
    });
});
