import { IFileUploadResponse } from "@modules/file-service/services/io/IFile";
import { Request } from "express";

export interface FileService
{
    upload(req: Request): Promise<IFileUploadResponse>;
}
