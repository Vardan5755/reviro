import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { FileService } from "@modules/file-service/services/FIleService";
import { IFileUploadResponse } from "@modules/file-service/services/io/IFile";
import {
    FileDataValidator
} from "@modules/file-service/services/validator/FileDataValidator";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import dotenv from "dotenv";
import { Request } from "express";
import { ValidationResult } from "joi";
import pino from "pino";

dotenv.config();

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing images.
 */
export class FileServiceImpl implements FileService
{
    /**
     * Singleton instance of FileService.
     */
    private static instance: FileService;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use FileServiceImpl.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of FileService.
     *
     * @returns The singleton instance of FileService.
     */
    public static getInstance(): FileService
    {
        if (!FileServiceImpl.instance)
        {
            FileServiceImpl.instance = new FileServiceImpl(Enforce);
        }

        return FileServiceImpl.instance;
    }

    /**
     * Uploads a new image to the server and returns the uploaded image path.
     *
     * @returns The created image.
     * @param req - The request object containing the image to upload.
     */
    public async upload({ body, files }: Request): Promise<IFileUploadResponse>
    {
        try
        {
            return <IFileUploadResponse> this.validateOutput(body.files);
        }
        catch (error)
        {
            const errMessage: string = `Failed to upload image with error: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param contract - The contract to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(contract: {} | {} [], type: ValidationTypes = ValidationTypes.SINGLE): IFileUploadResponse | IFileUploadResponse[] | IPaginatedResult<IFileUploadResponse>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: FileDataValidator.outputValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](contract);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
