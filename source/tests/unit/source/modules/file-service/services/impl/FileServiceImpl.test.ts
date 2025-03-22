import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { FileService } from "@modules/file-service/services/FIleService";
import { FileServiceImpl } from "@modules/file-service/services/impl/FileServiceImpl";
import { IFileUploadResponse } from "@modules/file-service/services/io/IFile";
import { FileDataValidator } from "@modules/file-service/services/validator/FileDataValidator";

describe("FileServiceImpl", (): void =>
{
    let imageService: FileServiceImpl;

    const path = {
        image: "image"
    } as any;

    const mockImage = { image: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };

    beforeEach((): void =>
    {
        imageService = FileServiceImpl.getInstance() as FileServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: FileService = FileServiceImpl.getInstance();
            const instance2: FileService = FileServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): FileServiceImpl => new FileServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void =>
    {
        const mockValidationResult = {
            error: null,
            value: mockImage
        };

        const spy = jest.spyOn(FileDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = imageService.validateOutput(mockImage, ValidationTypes.SINGLE);

        expect(result).toEqual(mockImage);

        expect(spy).toHaveBeenCalledWith(mockImage);

        spy.mockRestore();
    });

    it("should throw a ValidationError if output validation fails", (): void =>
    {
        const mockValidationResult = {
            error: {
                message: "Validation failed"
            },
            value: null
        };

        const spy = jest.spyOn(FileDataValidator, "outputValidate").mockReturnValue(mockValidationResult as any);

        expect(() => imageService.validateOutput(mockImage, ValidationTypes.SINGLE)).toThrow(ValidationError);

        expect(() => imageService.validateOutput(mockImage, ValidationTypes.SINGLE))
            .toThrow(new ValidationError(ValidationError.OUTPUT, mockValidationResult.error.message));

        spy.mockRestore();
    });

    describe("upload()", (): void =>
    {
        const req = {
            body: {
                image: "image"
            }
        } as any;

        it.skip("should upload a image successfully", async (): Promise<void> =>
        {
            jest.spyOn(imageService, "validateOutput").mockReturnValue(path);

            const result: IFileUploadResponse = await imageService.upload(req);

            expect(result).toEqual(path);
        });

        it("should throw an error if image upload fails", async (): Promise<void> =>
        {
            const imageData: Partial<IFileUploadResponse> = { path: "Test Company" };

            await expect(imageService.upload(imageData as any)).rejects.toThrow(ServerError);
        });
    });
});
