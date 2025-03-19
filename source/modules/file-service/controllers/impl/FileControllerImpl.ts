import { InstantiationError } from "@errors/InstantiationError";
import {
    FileController
} from "@modules/file-service/controllers/FileController";
import { FileService } from "@modules/file-service/services/FIleService";
import {
    FileServiceImpl
} from "@modules/file-service/services/impl/FileServiceImpl";
import { IFileUploadResponse } from "@modules/file-service/services/io/IFile";
import { IContract } from "@modules/user-service/services/io/IContract";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling image-related operations.
 * This class provides methods to create, delete, retrieve, and assign contracts.
 */
export class FileControllerImpl implements FileController
{
    /**
     * Singleton instance of ContractController.
     *
     * @private
     */
    private static instance: FileController;

    /**
     * The ContractService instance to use for image operations.
     * @private
     */
    private readonly service: FileService;

    /**
     * Constructs a new ContractController instance.
     *
     * @param service - The ContractService instance to use for image operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: FileService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ContractController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of ContractController.
     *
     * @returns The singleton instance of ContractController.
     */
    public static getInstance(): FileController
    {
        if (!FileControllerImpl.instance)
        {
            FileControllerImpl.instance = new FileControllerImpl(FileServiceImpl.getInstance(), Enforce);
        }

        return FileControllerImpl.instance;
    }

    /**
     * Handles the upload of a new image.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public uploadHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let image: IFileUploadResponse;

        try
        {
            image = await this.service.upload(req);
        }
        catch (error)
        {
            logger.error(`Failed to upload image with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, image, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param pagination -Whether to paginate the response.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        const serviceResponse: ServiceResponse =
            new ServiceResponse(res)
                .setStatus(status);

        if (pagination)
        {
            const { data, pages } = outcome as IPaginatedResult<IContract>;
            serviceResponse.setOutcome(data, pages);
        }
        else
        {
            serviceResponse.setOutcome(outcome);
        }

        serviceResponse.send();
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
