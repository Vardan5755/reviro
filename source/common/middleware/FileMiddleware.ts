import { FileError } from "@errors/FileError";
import { FileUtils } from "@utils/image/FileUtils";
import { createLogger } from "@utils/logger/Log";
import { NextFunction, Request, Response } from "express";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Middleware for handling multiple file uploads dynamically
 */
export function uploadFiles(req: Request, res: Response, next: NextFunction): void
{
    const upload = FileUtils.setupFileStorage().any();

    upload(req, res, (err: any) =>
    {
        if (err)
        {
            logger.error(`Error uploading files ${err.message}`);

            next(new FileError(FileError.FILE_UPLOAD_FAILED, `Failed to upload files: ${err.code}:${err.message}`));

            return;
        }

        next();
    });
}
