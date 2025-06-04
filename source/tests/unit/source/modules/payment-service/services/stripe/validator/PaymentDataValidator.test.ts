import {PaymentDataValidator} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import {StripeAccounts} from "@config/stripe/io/StripeAccounts";
import {ValidationResult} from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: jest.fn()
}));

const validData = {
    company_id: "123e4567-e89b-12d3-a456-426614174000",
    customer_id: "123e4567-e89b-12d3-a456-426614174000",
    name: "John Doe",
    phone: "1234567890",
    first_name: "John",
    last_name: "Doe",
    stripe_account: StripeAccounts.REVIRO,
    stripe_customer_id: "cus_12345",
    email: "john.doe@example.com",
    billing: null
};

const validPageData = {
    page: 1,
    limit: 10,
    status: "paid",
    stripe_account: StripeAccounts.SOCIAL_WAVE
};

const invalidData = {};

describe("PaymentDataValidator", (): void => {
    const {setupValidator} = require("@utils/validator/SetupValidator");
    const expectedResult: ValidationResult = {valid: true, errors: []} as unknown as ValidationResult;
    const expectedErrorResult: ValidationResult = {
        valid: false,
        errors: ["Invalid data error"]
    } as unknown as ValidationResult;

    it("should validate createStripeCustomerRequestBodySchema with valid data", (): void => {
        setupValidator.mockReturnValue({error: null});

        const result: ValidationResult = PaymentDataValidator.validateCreateCustomersRequestBody(validData);
        expect(result.error).toBeNull();
        expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["createStripeCustomersRequestBodySchema"]);
    });

    it("should invalidate createStripeCustomerRequestBodySchema with missing required fields", (): void => {
        const invalidData = {
            ...validData,
            name: ""
        };

        setupValidator.mockReturnValue({
            error: {
                details: [{message: "\"name\" is not allowed to be empty"}]
            }
        });

        const result: ValidationResult = PaymentDataValidator.validateCreateCustomersRequestBody(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"name\" is not allowed to be empty");
    });

    it("should validate createPaymentSchema with valid data", (): void => {
        setupValidator.mockReturnValue({error: null});

        const result: ValidationResult = PaymentDataValidator.validateCreatePaymentMethodRequestBody(validData);
        expect(result.error).toBeNull();
        expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["createPaymentMethodRequestBodySchema"]);
    });

    it("should validate getStripeCustomerRequestParamsSchema with valid data", (): void => {
        const validData = {
            id: "123e4567-e89b-12d3-a456-426614174000",
            stripe_account: StripeAccounts.REVIRO
        };

        setupValidator.mockReturnValue({error: null});

        const result: ValidationResult = PaymentDataValidator.validateGetStripeCustomerRequestBody(validData);
        expect(result.error).toBeNull();
        expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["getStripeCustomerRequestParamsSchema"]);
    });

    it("should invalidate getStripeCustomerRequestParamsSchema with missing id", (): void => {
        const invalidData = {
            stripe_account: StripeAccounts.REVIRO
        };

        setupValidator.mockReturnValue({
            error: {
                details: [{message: "\"id\" is required"}]
            }
        });

        const result: ValidationResult = PaymentDataValidator.validateGetStripeCustomerRequestBody(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"id\" is required");
    });

    it("should validate getInvoicesByStripeIdRequestQuerySchema with valid data", (): void => {
        setupValidator.mockReturnValue({error: null});

        const result: ValidationResult = PaymentDataValidator.validateGetInvoicesByStripeIdRequestQuery(validPageData);
        expect(result.error).toBeNull();
        expect(setupValidator).toHaveBeenCalledWith(validPageData, PaymentDataValidator["getInvoicesByStripeIdRequestQuerySchema"]);
    });

    it("should invalidate getInvoicesByStripeIdRequestQuerySchema with invalid status", (): void => {
        const invalidData = {
            ...validPageData,
            status: "invalid_status"
        };

        setupValidator.mockReturnValue({
            error: {
                details: [{message: "\"status\" must be one of [draft, open, paid, uncollectible, void]"}]
            }
        });

        const result: ValidationResult = PaymentDataValidator.validateGetInvoicesByStripeIdRequestQuery(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"status\" must be one of [draft, open, paid, uncollectible, void]");
    });

    describe("validateCreateStripeProductRequestBody", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.validateCreateStripeProductRequestBody(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["createStripeProductRequestBodySchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.validateCreateStripeProductRequestBody(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["createStripeProductRequestBodySchema"]);
        });
    });

    describe("validateGetInvoicesByStripeIdRequestParams", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.validateGetInvoicesByStripeIdRequestParams(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["getInvoicesByStripeIdRequestParamsSchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.validateGetInvoicesByStripeIdRequestParams(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["getInvoicesByStripeIdRequestParamsSchema"]);
        });
    });

    describe("validateGetPricesRequestBody", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.validateGetPricesRequestBody(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["getStripePricesRequestBodySchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.validateGetPricesRequestBody(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["getStripePricesRequestBodySchema"]);
        });
    });

    describe("validateGetPriceRequestBody", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.validateGetPriceRequestBody(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["getStripePriceRequestBodySchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.validateGetPriceRequestBody(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["getStripePriceRequestBodySchema"]);
        });
    });

    describe("validateCancelSubscriptionRequestBody", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.validateCancelSubscriptionRequestBody(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["cancelStripeSubscriptionRequestBodySchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.validateCancelSubscriptionRequestBody(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["cancelStripeSubscriptionRequestBodySchema"]);
        });
    });

    describe("validateWebhookRequestBody", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.validateWebhookRequestBody(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["webhookRequestBodySchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.validateWebhookRequestBody(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["webhookRequestBodySchema"]);
        });
    });

    describe("validateCheckoutSessionRequestBody", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.validateCheckoutSessionRequestBody(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["createCheckoutSessionSchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.validateCheckoutSessionRequestBody(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["createCheckoutSessionSchema"]);
        });
    });

    describe("priceOutputValidate", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.priceOutputValidate(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["priceOutputSchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.priceOutputValidate(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["priceOutputSchema"]);
        });
    });

    describe("chargeCustomerOutputValidate", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.chargeCustomerOutputValidate(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["chargeCustomerOutputSchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.chargeCustomerOutputValidate(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["chargeCustomerOutputSchema"]);
        });
    });

    describe("validateGetProductPricesRequestBody", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.validateGetProductPricesRequestBody(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalled();
        });
    });

    describe("subscriptionScheduleOutputValidate", (): void => {
        it("should return valid result when data is correct", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedResult);

            const result: ValidationResult = PaymentDataValidator.subscriptionScheduleOutputValidate(validData);

            expect(result).toEqual(expectedResult);
            expect(setupValidator).toHaveBeenCalledWith(validData, PaymentDataValidator["subscriptionScheduleOutputSchema"]);
        });

        it("should return invalid result when data is incorrect", (): void => {
            (setupValidator as jest.Mock).mockReturnValue(expectedErrorResult);

            const result: ValidationResult = PaymentDataValidator.subscriptionScheduleOutputValidate(invalidData);

            expect(result).toEqual(expectedErrorResult);
            expect(setupValidator).toHaveBeenCalledWith(invalidData, PaymentDataValidator["subscriptionScheduleOutputSchema"]);
        });
    });
});
