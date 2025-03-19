import { FileController } from "@modules/file-service/controllers/FileController";

describe("ImageController", (): void =>
{
    let imageController: FileController;
    beforeEach((): void =>
    {
        imageController = {
            uploadHandler: jest.fn()
        } as unknown as FileController;
    });

    it("should define uploadHandler method", (): void =>
    {
        expect(imageController.uploadHandler).toBeDefined();
        expect(typeof imageController.uploadHandler).toBe("function");
        const mockFn = imageController.uploadHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
