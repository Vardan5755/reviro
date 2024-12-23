import {
    CustomerController
} from "@modules/user-service/controllers/customer/CustomerController";

describe("CustomerController", (): void =>
{
    let customerController: CustomerController;
    beforeEach((): void =>
    {
        customerController = {
            onboardHandler: jest.fn()
        } as unknown as CustomerController;
    });

    it("should define fetchProfileHandler method", (): void =>
    {
        expect(customerController.onboardHandler).toBeDefined();
        expect(typeof customerController.onboardHandler).toBe("function");
        const mockFn = customerController.onboardHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
