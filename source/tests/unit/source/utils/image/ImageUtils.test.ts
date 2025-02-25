import { ImageUtils } from "@utils/image/ImageUtils";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import fs from "fs";
import sharp from "sharp";

jest.mock("fs", () => ({
    promises: {
        writeFile: jest.fn(),
        unlink: jest.fn(),
    },
    mkdirSync: jest.fn(),
    existsSync: jest.fn(),
}));

jest.mock("sharp", () => {
    return jest.fn().mockImplementation(() => ({
        resize: jest.fn().mockReturnThis(),
        png: jest.fn().mockReturnThis(),
        toBuffer: jest.fn().mockResolvedValue(Buffer.from("compressedImageBuffer")),
    }));
});

describe("ImageUtils", ():void => {

    const validBase64String = "data:image/png;base64,validBase64String";
    let result:string;

    afterEach(():void => {
        jest.clearAllMocks();
    });

    describe("saveBase64Image", ():void => {

        it("should save valid base64 string as image and return image path", async (): Promise<void> => {
            const folder = "/images";
            const filePathRegex = /^\/images\/\d{11,15}-\d{7,11}\.png$/;

            jest.spyOn(fs.promises, "writeFile").mockResolvedValue(undefined);
            jest.spyOn(fs, "mkdirSync").mockImplementation();

            result = await ImageUtils.saveBase64Image(validBase64String, folder);

            expect(filePathRegex.test(result)).toBe(true);
            expect(fs.promises.writeFile).toHaveBeenCalled();
        });

        it("should throw ValidationError for invalid base64 string format", async ():Promise<void> => {
            const invalidBase64String = "invalidBase64";
            await expect(ImageUtils.saveBase64Image(invalidBase64String)).rejects.toThrow(ValidationError);
        });

        it("should throw ServerError if error occurs while saving image", async ():Promise<void> => {

            fs.promises.writeFile = jest.fn().mockRejectedValue(new Error("Write Error"));

            await expect(ImageUtils.saveBase64Image(validBase64String)).rejects.toThrow(ServerError);
        });
    });

    describe("deleteImage", ():void => {

        const imagePath = "/images/image.png";
        const folder = "/mock/folder";

        it("should delete image if path exists", async ():Promise<void> => {

            fs.existsSync = jest.fn().mockReturnValue(true);
            fs.promises.unlink = jest.fn().mockResolvedValue(undefined);

            await ImageUtils.deleteImage(imagePath, folder);

            expect(fs.promises.unlink).toHaveBeenCalledWith(`${folder}/images/image.png`);
        });

        it("should throw ServerError if error occurs while deleting image", async ():Promise<void> => {

            fs.existsSync = jest.fn().mockReturnValue(true);
            fs.promises.unlink = jest.fn().mockRejectedValue(new Error("Delete Error"));

            await expect(ImageUtils.deleteImage(imagePath, folder)).rejects.toThrow(ServerError);
            await expect(ImageUtils.deleteImage(imagePath, folder)).rejects.toThrow("Failed to delete image at path /images/image.png with error: Delete Error");
        });

        it("should return immediately if imagePath is empty", async (): Promise<void> => {

            await ImageUtils.deleteImage("", folder);
            await ImageUtils.deleteImage(null as unknown as string, folder);
            await ImageUtils.deleteImage(undefined as unknown as string, folder);

            expect(fs.existsSync).not.toHaveBeenCalled();
            expect(fs.promises.unlink).not.toHaveBeenCalled();
        });


        it("should not delete image if path does not exist", async ():Promise<void> => {

            fs.existsSync = jest.fn().mockReturnValue(false);

            await ImageUtils.deleteImage(imagePath, folder);

            expect(fs.promises.unlink).not.toHaveBeenCalled();
        });
    });

    describe("saveEntityImages", ():void => {

        it("should save images for a single entity", async ():Promise<void> => {
            const entity = {
                image: "/images/someimage.png"
            };

            const saveBase64ImageMock = jest.spyOn(ImageUtils, "saveBase64Image").mockResolvedValue("/images/someimage.png");

            await ImageUtils.saveEntityImages(entity);

            expect(saveBase64ImageMock).toHaveBeenCalledWith(entity.image);
            expect(entity.image).toBe("/images/someimage.png");
        });

        it("should save images for an array of entities", async ():Promise<void> => {
            const entities:{image:string}[] = [
                { image: "data:image/png;base64,validBase64String" },
                { image: "data:image/png;base64,anotherBase64String" }
            ];

            const saveBase64ImageMock = jest.spyOn(ImageUtils, "saveBase64Image").mockResolvedValue("/images/someimage.png");

            await ImageUtils.saveEntityImages(entities);

            expect(saveBase64ImageMock).toHaveBeenCalledTimes(2);
        });

        it("should handle nested entities", async ():Promise<void> => {
            const entity = {
                image: "data:image/png;base64,validBase64String",
                nested: {
                    image: "data:image/png;base64,anotherBase64String"
                }
            };

            const saveBase64ImageMock = jest.spyOn(ImageUtils, "saveBase64Image").mockResolvedValue("/images/someimage.png");

            await ImageUtils.saveEntityImages(entity);

            expect(saveBase64ImageMock).toHaveBeenCalledTimes(2);
        });
    });

    describe("updateImage", ():void => {
        it("should delete old image and save new image", async ():Promise<void> => {
            const oldImagePath = "/images/oldImage.png";
            const newBase64Image = "data:image/png;base64,newImageString";

            const deleteImageMock = jest.spyOn(ImageUtils, "deleteImage").mockResolvedValue(undefined);
            const saveBase64ImageMock = jest.spyOn(ImageUtils, "saveBase64Image").mockResolvedValue("/images/newImage.png");

            result = await ImageUtils.updateImage(oldImagePath, newBase64Image);

            expect(deleteImageMock).toHaveBeenCalledWith(oldImagePath);
            expect(saveBase64ImageMock).toHaveBeenCalled();
            expect(result).toBe("/images/newImage.png");
        });

        it("should return undefined if no new image is provided", async ():Promise<void> => {
            result = await ImageUtils.updateImage("/images/oldImage.png", undefined);
            expect(result).toBeUndefined();
        });
    });

    describe("compressImage", ():void => {

        const base64Image = "validBase64String";
        const sharpMock = sharp as jest.MockedFunction<typeof sharp>;

        it("should throw ServerError if error occurs while compressing image", async ():Promise<void> => {

            sharpMock.mockReturnValueOnce({
                resize: jest.fn().mockReturnThis(),
                png: jest.fn().mockReturnThis(),
                toBuffer: jest.fn().mockRejectedValue(new Error("Compression Error"))
            } as unknown as sharp.Sharp);

            await expect(ImageUtils.compressImage(base64Image)).rejects.toThrow(ServerError);
        });

        it("should compress image successfully", async ():Promise<void> => {
            const quality = 80;
            const compressedBuffer:Buffer = Buffer.from("compressedImageBuffer");

            sharpMock.mockReturnValueOnce({
                resize: jest.fn().mockReturnThis(),
                png: jest.fn().mockReturnThis(),
                toBuffer: jest.fn().mockResolvedValue(compressedBuffer),
            } as unknown as sharp.Sharp);

            const result:Buffer = await ImageUtils.compressImage(base64Image, quality);

            expect(result).toBe(compressedBuffer);
            expect(sharpMock).toHaveBeenCalledWith(expect.any(Buffer));
        });
    });
});
