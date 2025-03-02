import { ImageMiddlewares } from "@modules/file-service/routes/io/ImageMiddlewares";
import { verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ImageUtils } from "@utils/image/ImageUtils";
import { NextFunction } from "express";

jest.mock("@common/middleware/AuthorizeMiddleware", () => ({
    authorize: jest.fn(() => jest.fn()),
    verifyJwtToken: jest.fn(() => jest.fn())
}));

jest.mock("@common/middleware/CommonMiddleware", () => ({
    supportedHttpMethods: jest.fn(() => jest.fn())
}));

jest.mock("@utils/image/ImageUtils");

jest.mock("@common/middleware/ValidateMiddleware", () => ({
    validate: jest.fn(() => jest.fn())
}));

describe("ImageMiddlewares", (): void =>
{
    const req = { body: {}, params: { id: "123" } } as any;
    const res = {} as any;
    const next = jest.fn();

    beforeEach(() =>
    {
        ImageUtils.setupImageDirectory = jest.fn().mockReturnValue({
            single: jest.fn().mockImplementation(() => (req: Request, res: Response, next: NextFunction) => next())
        });
    });

    it("should define common middlewares", (): void =>
    {
        expect(ImageMiddlewares.common.uploadMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.POST);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define uploadMiddlewares", async (): Promise<void> =>
    {
        const [imageMiddleware] = ImageMiddlewares.create.uploadMiddlewares;

        await imageMiddleware(req, res, next);

        expect(ImageUtils.setupImageDirectory).toHaveBeenCalled();
        expect(ImageUtils.setupImageDirectory().single).toHaveBeenCalledWith("image");

        expect(next).toHaveBeenCalled();
    });
});
