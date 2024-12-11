import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import {
    NgoController
} from "source/modules/ngo-service/controllers/NgoController";
import {
    NgoServiceImpl
} from "source/modules/ngo-service/services/impl/NgoServiceImpl";
import { NgoService } from "source/modules/ngo-service/services/NgoService";
import { INgo } from "../../services/io/INgo";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling ngo-related operations.
 * This class provides methods to create, delete, retrieve, and assign ngos.
 */
export class NgoControllerImpl implements NgoController
{
    /**
     * The singleton instance of `NgoController`.
     * @private
     */
    private static instance: NgoControllerImpl;

    /**
     * The NgoService instance.
     * @private
     */
    private service: NgoService;

    /**
     * Constructs a new NgoController instance.
     *
     * @param service - The NgoService instance to use for ngo operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: NgoService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use NgoController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of NgoController.
     *
     * @returns The singleton instance of NgoController.
     */
    public static getInstance(): NgoController
    {
        if (!NgoControllerImpl.instance)
        {
            NgoControllerImpl.instance = new NgoControllerImpl(NgoServiceImpl.getInstance(), Enforce);
        }

        return NgoControllerImpl.instance;
    }

    /**
     * Handles the creation of a new ngo.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let ngo: INgo;

        try
        {
            ngo = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create ngo with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, ngo, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a ngo.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public deleteHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: IDeleteBody;

        try
        {
            deleteBody = await this.service.delete(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, deleteBody);
    };

    /**
     * Handles updating a ngo.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let ngo: INgo;

        try
        {
            ngo = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update ngo with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, ngo);
    };

    /**
     * Handles retrieving a ngo by ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let ngo: INgo;

        try
        {
            ngo = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, ngo);
    };

    /**
     * Handles retrieving a ngo by Company ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByCompanyIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let ngo: INgo[];

        try
        {
            ngo = await this.service.fetchByCompanyId(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, ngo);
    };

    /**
     * Handles retrieving a ngo by location ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByLocationIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let ngo: INgo[];

        try
        {
            ngo = await this.service.fetchByLocationId(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, ngo);
    };

    /**
     * Handles retrieving all ngos.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let ngos: IPaginatedResult<INgo>;

        try
        {
            ngos = await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            logger.error(`Failed to get Ngos with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, ngos, true);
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
        const serviceResponse: ServiceResponse = new ServiceResponse(res)
            .setStatus(status);

        if (pagination)
        {
            const { data, pages } = outcome as IPaginatedResult<INgo>;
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
