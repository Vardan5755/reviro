import { verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { uploadFiles } from "@common/middleware/FileMiddleware";
import { HttpMethods } from "@utils/http/HttpMethods";

export const ImageMiddlewares = {
    common: {
        uploadMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            verifyJwtToken()
        ]
    },
    create: {
        uploadMiddlewares: [uploadFiles]
    }
};
