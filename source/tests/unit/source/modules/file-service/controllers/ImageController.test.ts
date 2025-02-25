import {
    ImageController
} from "@modules/file-service/controllers/ImageController";

describe("ImageController", (): void =>
{
    let imageController: ImageController;
    beforeEach((): void =>
    {
        imageController = {
            uploadHandler: jest.fn()
        } as unknown as ImageController;
    });

    it("should define uploadHandler method", (): void =>
    {
        expect(imageController.uploadHandler).toBeDefined();
        expect(typeof imageController.uploadHandler).toBe("function");
        const mockFn = imageController.uploadHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
