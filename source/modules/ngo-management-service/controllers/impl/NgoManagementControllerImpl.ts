import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { NgoManagementController } from "../NgoManagementController";
import { NgoManagementService } from "../../services/NgoManagementService";
import { createLogger } from "../../../../utils/logger/Log";
import {
    NgoManagementServiceImpl
} from "../../services/impl/NgoManagementServiceImpl";
import { INgo } from "../../services/io/INgo";
import { ServiceResponse } from "../../../../utils/response/ServiceResponse";
import { InstantiationError } from "../../../../errors/InstantiationError";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling ngo-related operations.
 * This class provides methods to create, delete, retrieve, and assign ngos.
 */
export class NgoManagementControllerImpl implements NgoManagementController
{
    private static instance: NgoManagementControllerImpl;
    private service: NgoManagementService;

    /**
     * Constructs a new NgoManagementController instance.
     *
     * @param service - The NgoManagementService instance to use for ngo operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: NgoManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use NgoManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of NgoManagementController.
     *
     * @returns The singleton instance of NgoManagementController.
     */
    public static getInstance(): NgoManagementController
    {
        if (!NgoManagementControllerImpl.instance)
        {
            NgoManagementControllerImpl.instance = new NgoManagementControllerImpl(NgoManagementServiceImpl.getInstance(), Enforce);
        }

        return NgoManagementControllerImpl.instance;
    }

    /**
     * Handles the creation of a new ngo.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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

        this.handleSuccessResponse(res, ngo, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a ngo.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public deleteHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: { id: string; deleteCount: number };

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
    public updateHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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
    public async fetchByIdHandler(req: Request, res: Response, next: NextFunction): Promise<void>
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
    }

    /**
     * Handles retrieving a ngo by Company ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByCompanyIdHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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
    public fetchByLocationIdHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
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
    public fetchAllHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let ngos: INgo[];

        try
        {
            ngos = await this.service.fetchAll();
        }
        catch (error)
        {
            logger.error(`Failed to get Ngos with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, ngos);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
