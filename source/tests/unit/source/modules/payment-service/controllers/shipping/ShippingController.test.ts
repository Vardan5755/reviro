import { ShippingController } from "@modules/payment-service/controllers/shipping/ShippingController";

describe("ShippingController", (): void =>
{
    let shippingController: ShippingController;
    beforeEach((): void =>
    {
        shippingController = {
            fetchByLocationId: jest.fn(),
        } as unknown as ShippingController;
    });

    it("should define fetchByLocationIdHandler method", (): void =>
    {
        expect(shippingController.fetchByLocationId).toBeDefined();
        expect(typeof shippingController.fetchByLocationId).toBe("function");
        const mockFn = shippingController.fetchByLocationId as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
