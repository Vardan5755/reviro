import { InstantiationError } from "@errors/InstantiationError";
import {
    ImageController
} from "@modules/file-service/controllers/ImageController";
import { ImageService } from "@modules/file-service/services/ImageService";
import {
    ImageServiceImpl
} from "@modules/file-service/services/impl/ImageServiceImpl";
import { IImageUploadResponse } from "@modules/file-service/services/io/IImage";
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
export class ImageControllerImpl implements ImageController
{
    /**
     * Singleton instance of ContractController.
     *
     * @private
     */
    private static instance: ImageController;

    /**
     * The ContractService instance to use for image operations.
     * @private
     */
    private readonly service: ImageService;

    /**
     * Constructs a new ContractController instance.
     *
     * @param service - The ContractService instance to use for image operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: ImageService, enforce: () => void)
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
    public static getInstance(): ImageController
    {
        if (!ImageControllerImpl.instance)
        {
            ImageControllerImpl.instance = new ImageControllerImpl(ImageServiceImpl.getInstance(), Enforce);
        }

        return ImageControllerImpl.instance;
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
        let image: IImageUploadResponse;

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
