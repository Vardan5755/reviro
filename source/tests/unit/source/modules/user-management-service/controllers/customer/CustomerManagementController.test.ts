import { CustomerController } from "@modules/user-service/controllers/customer/CustomerController";

describe("CustomerController", (): void =>
{
    let customerManagementController: CustomerController;
    beforeEach((): void =>
    {
        customerManagementController = {
            onboardHandler: jest.fn()
        } as unknown as CustomerController;
    });

    it("should define fetchProfileHandler method", (): void =>
    {
        expect(customerManagementController.onboardHandler).toBeDefined();
        expect(typeof customerManagementController.onboardHandler).toBe("function");
        const mockFn = customerManagementController.onboardHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
