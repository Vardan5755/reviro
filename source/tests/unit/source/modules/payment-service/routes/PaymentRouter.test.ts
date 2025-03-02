import { PaymentRouter } from "@modules/payment-service/routes/PaymentRouter";
import { InstantiationError } from "@errors/InstantiationError";
import { StripeRouter } from "@modules/payment-service/routes/stripe/StripeRouter";
import { BillingRouter } from "@modules/payment-service/routes/billing/BillingRouter";
import { ShippingRouter } from "@modules/payment-service/routes/shipping/ShippingRouter";
import { SubscriptionRouter } from "@modules/payment-service/routes/subscription/SubscriptionRouter";

jest.mock('express', () => {
    const mockRouterInstance = {
        route: jest.fn(() => ({
            all: jest.fn(),
            get: jest.fn(),
        })),
        get: jest.fn(),
        use: jest.fn(),
    };

    return {
        Router: jest.fn(() => mockRouterInstance),
        __mockRouterInstance: mockRouterInstance,
    };
});

jest.mock("@modules/payment-service/routes/stripe/StripeRouter", () => ({
    StripeRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/payment-service/routes/billing/BillingRouter", () => ({
    BillingRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/payment-service/routes/shipping/ShippingRouter", () => ({
    ShippingRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/payment-service/routes/subscription/SubscriptionRouter", () => ({
    SubscriptionRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

describe("PaymentRouter", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw an InstantiationError if instantiated directly", (): void =>
    {
        expect((): PaymentRouter => new PaymentRouter((): void =>
        {
        })).toThrow(InstantiationError);
        expect((): PaymentRouter => new PaymentRouter((): void =>
        {
        })).toThrow(
            "Error: Instantiation failed: Use PaymentRouter.getInstance() instead of new."
        );
    });

    it("should initialize routes correctly", (): void =>
    {
        PaymentRouter.getInstance();
        const stripeRouterInstance: StripeRouter = StripeRouter.getInstance();
        const billingRouterInstance: BillingRouter = BillingRouter.getInstance();
        const shippingRouterInstance: ShippingRouter = ShippingRouter.getInstance();
        const subscriptionRouterInstance: SubscriptionRouter = SubscriptionRouter.getInstance();

        stripeRouterInstance.getRouter();
        billingRouterInstance.getRouter();
        shippingRouterInstance.getRouter();
        subscriptionRouterInstance.getRouter()

        const { __mockRouterInstance } = jest.requireMock("express");

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/stripe", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/subscription", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/billing", expect.any(Object));
        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/shipping", expect.any(Object));
    });

    it("should create and return a singleton instance using getInstance", (): void =>
    {
        const instance1: PaymentRouter = PaymentRouter.getInstance();
        const instance2: PaymentRouter = PaymentRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1.getRouter).toBeDefined();
    });
});
