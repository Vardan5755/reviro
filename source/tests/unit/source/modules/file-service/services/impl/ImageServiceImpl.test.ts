import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ImageServiceImpl } from "@modules/file-service/services/impl/ImageServiceImpl";
import { ImageService } from "@modules/file-service/services/ImageService";
import { ImageDataValidator } from "@modules/file-service/services/validator/ImageDataValidator";
import { ValidationTypes } from "@common/io/ResponseTypes";
import { IImageUploadResponse } from "@modules/file-service/services/io/IImage";
import { ValidationError } from "@errors/ValidationError";

describe("ImageServiceImpl", (): void =>
{
    let imageService: ImageServiceImpl;

    const path = {
        image: "image"
    } as any;

    const mockImage = { image: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };

    beforeEach((): void =>
    {
        imageService = ImageServiceImpl.getInstance() as ImageServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: ImageService = ImageServiceImpl.getInstance();
            const instance2: ImageService = ImageServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): ImageServiceImpl => new ImageServiceImpl((): void =>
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

        const spy = jest.spyOn(ImageDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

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

        const spy = jest.spyOn(ImageDataValidator, "outputValidate").mockReturnValue(mockValidationResult as any);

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

        it("should upload a image successfully", async (): Promise<void> =>
        {
            jest.spyOn(imageService, "validateOutput").mockReturnValue(path);

            const result: IImageUploadResponse = await imageService.upload(req);

            expect(result).toEqual(path);
        });

        it("should throw an error if image upload fails", async (): Promise<void> =>
        {
            const imageData: Partial<IImageUploadResponse> = { path: "Test Company" };

            await expect(imageService.upload(imageData as any)).rejects.toThrow(ServerError);
        });
    });
});
