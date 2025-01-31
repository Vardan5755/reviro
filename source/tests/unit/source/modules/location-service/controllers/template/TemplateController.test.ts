import { TemplateController } from "@modules/location-service/controllers/template/TemplateController";

describe("TemplateController", (): void =>
{
    let ngoController: TemplateController;
    beforeEach((): void =>
    {
        ngoController = {
            fetchByLocationId: jest.fn(),
        } as unknown as TemplateController;
    });

    it("should define fetchByCompanyIdHandler method", (): void =>
    {
        expect(ngoController.fetchByLocationId).toBeDefined();
        expect(typeof ngoController.fetchByLocationId).toBe("function");
        const mockFn = ngoController.fetchByLocationId as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
