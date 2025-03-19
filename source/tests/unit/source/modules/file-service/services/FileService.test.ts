import { FileService } from "@modules/file-service/services/FIleService";
import { IFileUploadResponse } from "@modules/file-service/services/io/IFile";

const mockUpload = jest.fn();

describe("FileService", (): void =>
{
    let imageService: FileService;
    let result: IFileUploadResponse;

    const image = {
        image: "asdknkasdmasd"
    };

    const path = "/asdasda/asdsa";

    beforeEach((): void =>
    {
        imageService = {
            upload: mockUpload
        } as unknown as FileService;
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
