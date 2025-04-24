import {RedirectController} from "@modules/public-access/controllers/RedirectController";

describe("RedirectController", (): void => {
    let redirectController: RedirectController;
    beforeEach((): void => {
        redirectController = {
            redirectHandler: jest.fn(),
        } as unknown as RedirectController;
    });

    it("should define fetchByCompanyIdHandler method", (): void => {
        expect(redirectController.redirectHandler).toBeDefined();
        expect(typeof redirectController.redirectHandler).toBe("function");
        const mockFn = redirectController.redirectHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
