import { verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ImageUtils } from "@utils/image/ImageUtils";
import { NextFunction, Request, Response } from "express";

export const ImageMiddlewares = {
    common: {
        uploadMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            verifyJwtToken()
        ]
    },
    create: {
        uploadMiddlewares: [(req: Request, res: Response, next: NextFunction): void | Promise<void> => ImageUtils.setupImageDirectory().single("image")(req, res, next)]
    }
};
