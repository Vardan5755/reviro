import { ImageService } from "@modules/file-service/services/ImageService";
import { IImageUploadResponse } from "@modules/file-service/services/io/IImage";

const mockUpload = jest.fn();

describe("ImageService", (): void =>
{
    let imageService: ImageService;
    let result: IImageUploadResponse;

    const image = {
        image: "asdknkasdmasd"
    };

    const path = "/asdasda/asdsa";

    beforeEach((): void =>
    {
        imageService = {
            upload: mockUpload
        } as unknown as ImageService;
    });

    describe("upload", (): void =>
    {
        it("should create a ngo successfully", async (): Promise<void> =>
        {
            mockUpload.mockResolvedValue(path);

            result = await imageService.upload(image as any);

            expect(result).toEqual(path);
            expect(mockUpload).toHaveBeenCalledWith(image);
            expect(mockUpload).toHaveBeenCalledTimes(1);
        });
    });
});
