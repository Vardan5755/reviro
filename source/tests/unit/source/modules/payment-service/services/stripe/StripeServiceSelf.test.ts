import { StripeServiceSelf } from "@modules/payment-service/services/stripe/StripeServiceSelf";
import { IShipping } from "@modules/payment-service/services/io/IShipping";
import {IStripeEntity} from "@modules/payment-service/services/stripe/io/IStripe";

const mockCreateStripeCheckoutSession = jest.fn();

const stripe: IStripeEntity = {
    id:"123",
};

describe("ShippingService", (): void =>
{
    let stripeSelfService: StripeServiceSelf;
    let result: IShipping;
    const body: Partial<IShipping> = { street: "Test Company" };

    beforeEach((): void =>
    {
        stripeSelfService = {
            createStripeCheckoutSession: mockCreateStripeCheckoutSession,
        } as unknown as StripeServiceSelf;
    });

    describe("create", (): void =>
    {
        it("should create stripe checkout session", async (): Promise<void> =>
        {
            mockCreateStripeCheckoutSession.mockResolvedValue(stripe);

            result = await stripeSelfService.createStripeCheckoutSession(body);

            expect(result).toEqual(stripe);
            expect(mockCreateStripeCheckoutSession).toHaveBeenCalled();
            expect(mockCreateStripeCheckoutSession).toHaveBeenCalledTimes(1);
        });
    });
});
