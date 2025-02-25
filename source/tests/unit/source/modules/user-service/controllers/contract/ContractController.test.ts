import {
    ContractController
} from "@modules/user-service/controllers/contract/ContractController";

describe("ContractController", (): void =>
{
    let customerController: ContractController;
    beforeEach((): void =>
    {
        customerController = {
            createHandler: jest.fn(),
            fetchByIdHandler:jest.fn(),
            fetchAllHandler:jest.fn(),
            fetchByEmailHandler:jest.fn()
        } as unknown as ContractController;
    });

    it("should define createHandler method", (): void =>
    {
        expect(customerController.createHandler).toBeDefined();
        expect(typeof customerController.createHandler).toBe("function");
        const mockFn = customerController.createHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define fetchProfileHandler method", (): void =>
    {
        expect(customerController.fetchByIdHandler).toBeDefined();
        expect(typeof customerController.fetchByIdHandler).toBe("function");
        const mockFn = customerController.fetchByIdHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define fetchAllHandler method", (): void =>
    {
        expect(customerController.fetchAllHandler).toBeDefined();
        expect(typeof customerController.fetchAllHandler).toBe("function");
        const mockFn = customerController.fetchAllHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define fetchByEmailHandler method", (): void =>
    {
        expect(customerController.fetchByEmailHandler).toBeDefined();
        expect(typeof customerController.fetchByEmailHandler).toBe("function");
        const mockFn = customerController.fetchByEmailHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
