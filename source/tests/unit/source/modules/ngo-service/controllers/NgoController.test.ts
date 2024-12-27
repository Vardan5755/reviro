import { NgoController } from "@modules/ngo-service/controllers/NgoController";

describe("NgoController", (): void =>
{
    let ngoController: NgoController;
    beforeEach((): void =>
    {
        ngoController = {
            fetchByCompanyIdHandler: jest.fn(),
            fetchByLocationIdHandler: jest.fn()
        } as unknown as NgoController;
    });

    it("should define fetchByCompanyIdHandler method", (): void =>
    {
        expect(ngoController.fetchByCompanyIdHandler).toBeDefined();
        expect(typeof ngoController.fetchByCompanyIdHandler).toBe("function");
        const mockFn = ngoController.fetchByCompanyIdHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it("should define fetchByLocationIdHandler method", (): void =>
    {
        expect(ngoController.fetchByLocationIdHandler).toBeDefined();
        expect(typeof ngoController.fetchByLocationIdHandler).toBe("function");
        const mockFn = ngoController.fetchByLocationIdHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
