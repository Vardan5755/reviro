import { InstantiationError } from "@errors/InstantiationError";
import {
    ContractController
} from "@modules/user-service/controllers/contract/ContractController";
import {
    ContractService
} from "@modules/user-service/services/contract/ContractService";
import {
    ContractServiceImpl
} from "@modules/user-service/services/contract/impl/ContractServiceImpl";

import { IContract } from "@modules/user-service/services/io/IContract";
import { ImageUtils } from "@utils/image/ImageUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling contract-related operations.
 * This class provides methods to create, delete, retrieve, and assign contracts.
 */
export class ContractControllerImpl implements ContractController
{
    /**
     * Singleton instance of ContractController.
     *
     * @private
     */
    private static instance: ContractController;

    /**
     * The ContractService instance to use for contract operations.
     * @private
     */
    private readonly service: ContractService;

    /**
     * Constructs a new ContractController instance.
     *
     * @param service - The ContractService instance to use for contract operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: ContractService, enforce: () => void)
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
    public static getInstance(): ContractController
    {
        if (!ContractControllerImpl.instance)
        {
            ContractControllerImpl.instance = new ContractControllerImpl(ContractServiceImpl.getInstance(), Enforce);
        }

        return ContractControllerImpl.instance;
    }

    /**
     * Handles the creation of a new contract.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let contract: IContract;

        try
        {
            if (req.body.image)
            {
                req.body.image = await ImageUtils.saveBase64Image(req.body);
            }

            contract = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create contract with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, contract, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles retrieving a contract by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let contract: IContract;

        try
        {
            contract = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, contract);
    };

    /**
     * Handles retrieving a contract by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByEmailHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let contract: Partial<IContract>;

        try
        {
            contract = await this.service.fetchByEmail(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, contract);
    };

    /**
     * Handles retrieving all contracts.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let contracts: IPaginatedResult<IContract>;

        try
        {
            contracts = <IPaginatedResult<IContract>> await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            logger.error(`Failed to get contracts with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, contracts, true);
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
