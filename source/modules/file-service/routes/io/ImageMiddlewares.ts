import { authenticatePublicApiKey } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { uploadFiles } from "@common/middleware/FileMiddleware";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ApiKeyHeader } from "@common/io/enum/IApiKeys";

export const ImageMiddlewares = {
    common: {
        uploadMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            authenticatePublicApiKey(process.env.PUBLIC_API_KEY, ApiKeyHeader.X_API_KEY)
        ]
    },
    create: {
        uploadMiddlewares: [uploadFiles]
    }
};
