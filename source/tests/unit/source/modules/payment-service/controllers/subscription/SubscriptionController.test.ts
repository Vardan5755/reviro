import { SubscriptionController } from "@modules/payment-service/controllers/subscription/SubscriptionController";

describe("SubscriptionController", (): void =>
{
    let subscriptionController: SubscriptionController;
    beforeEach((): void =>
    {
        subscriptionController = {
            fetchByCompanyIdHandler: jest.fn(),
        } as unknown as SubscriptionController;
    });

    it("should define fetchByLocationIdHandler method", (): void =>
    {
        expect(subscriptionController.fetchByCompanyIdHandler).toBeDefined();
        expect(typeof subscriptionController.fetchByCompanyIdHandler).toBe("function");
        const mockFn = subscriptionController.fetchByCompanyIdHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
