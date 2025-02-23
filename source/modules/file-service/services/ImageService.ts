import { IImageUploadResponse } from "@modules/file-service/services/io/IImage";
import { Request } from "express";

export interface ImageService
{
    upload(req: Request): Promise<IImageUploadResponse>;
}
