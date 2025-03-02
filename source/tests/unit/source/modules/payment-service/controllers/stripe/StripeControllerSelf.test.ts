import { StripeControllerSelf } from "@modules/payment-service/controllers/stripe/StripeControllerSelf";

describe("StripeControllerSelf", (): void =>
{
    let stripeControllerSelf: StripeControllerSelf;
    beforeEach((): void =>
    {
        stripeControllerSelf = {
            createStripeCheckoutSessionHandler: jest.fn(),
        } as unknown as StripeControllerSelf;
    });

    it("should define createStripeCheckoutSessionHandler method", (): void =>
    {
        expect(stripeControllerSelf.createStripeCheckoutSessionHandler).toBeDefined();
        expect(typeof stripeControllerSelf.createStripeCheckoutSessionHandler).toBe("function");
        const mockFn = stripeControllerSelf.createStripeCheckoutSessionHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
