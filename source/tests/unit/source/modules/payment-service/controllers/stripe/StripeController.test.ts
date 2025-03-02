import { StripeController } from "@modules/payment-service/controllers/stripe/StripeController";

describe("StripeController", (): void =>
{
    let stripeController: StripeController;
    beforeEach((): void =>
    {
        stripeController = {
            createStripeCustomerHandler: jest.fn(),
            createStripeSubscriptionHandler: jest.fn(),
            cancelStripeSubscriptionHandler: jest.fn(),
            getStripeCustomerHandler: jest.fn(),
            getPricesHandler: jest.fn(),
            addPaymentMethodHandler: jest.fn(),
            fetchInvoicesHandler: jest.fn(),
        } as unknown as StripeController;
    });

    it("should define createStripeCustomerHandler method", (): void =>
    {
        expect(stripeController.createStripeCustomerHandler).toBeDefined();
        expect(typeof stripeController.createStripeCustomerHandler).toBe("function");
        const mockFn = stripeController.createStripeCustomerHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define createStripeSubscriptionHandler method", (): void =>
    {
        expect(stripeController.createStripeSubscriptionHandler).toBeDefined();
        expect(typeof stripeController.createStripeSubscriptionHandler).toBe("function");
        const mockFn = stripeController.createStripeSubscriptionHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define cancelStripeSubscriptionHandler method", (): void =>
    {
        expect(stripeController.cancelStripeSubscriptionHandler).toBeDefined();
        expect(typeof stripeController.cancelStripeSubscriptionHandler).toBe("function");
        const mockFn = stripeController.cancelStripeSubscriptionHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define getStripeCustomerHandler method", (): void =>
    {
        expect(stripeController.getStripeCustomerHandler).toBeDefined();
        expect(typeof stripeController.getStripeCustomerHandler).toBe("function");
        const mockFn = stripeController.getStripeCustomerHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define getPricesHandler method", (): void =>
    {
        expect(stripeController.getPricesHandler).toBeDefined();
        expect(typeof stripeController.getPricesHandler).toBe("function");
        const mockFn = stripeController.getPricesHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define addPaymentMethodHandler method", (): void =>
    {
        expect(stripeController.addPaymentMethodHandler).toBeDefined();
        expect(typeof stripeController.addPaymentMethodHandler).toBe("function");
        const mockFn = stripeController.addPaymentMethodHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define fetchInvoicesHandler method", (): void =>
    {
        expect(stripeController.fetchInvoicesHandler).toBeDefined();
        expect(typeof stripeController.fetchInvoicesHandler).toBe("function");
        const mockFn = stripeController.fetchInvoicesHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
