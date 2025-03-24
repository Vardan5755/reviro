import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import {
    PartnerController
} from "@modules/fulfillment-service/controllers/partner/PartnerController";
import {
    PartnerServiceImpl
} from "@modules/fulfillment-service/services/partner/impl/PartnerServiceImpl";
import {
    IPartner
} from "@modules/fulfillment-service/services/partner/io/IPartner";
import {
    PartnerService
} from "@modules/fulfillment-service/services/partner/PartnerService";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling partner-related operations.
 * This class provides methods to create, delete, retrieve, and assign partners.
 */
export class PartnerControllerImpl implements PartnerController
{
    /**
     * The singleton instance of `PartnerController`.
     * @private
     */
    private static instance: PartnerController;

    /**
     * The PartnerService instance.
     * @private
     */
    private service: PartnerService;

    /**
     * Constructs a new PartnerController instance.
     *
     * @param service - The PartnerService instance to use for partner operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: PartnerService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PartnerControllerImpl.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of PartnerController.
     *
     * @returns The singleton instance of PartnerController.
     */
    public static getInstance(): PartnerController
    {
        if (!PartnerControllerImpl.instance)
        {
            PartnerControllerImpl.instance = new PartnerControllerImpl(PartnerServiceImpl.getInstance(), Enforce);
        }

        return PartnerControllerImpl.instance;
    }

    /**
     * Handles the creation of a new partner.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let partner: IPartner;

        try
        {
            partner = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create partner with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, partner, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a partner.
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
     * Handles updating a partner.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let partner: IPartner;

        try
        {
            partner = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update partner with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, partner);
    };

    /**
     * Handles retrieving a partner by ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let partner: IPartner;

        try
        {
            partner = await this.service.fetchById(req.params, null);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, partner);
    };

    /**
     * Handles retrieving all partners.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let partners: IPaginatedResult<IPartner>;

        try
        {
            partners = await this.service.fetchAll(req.query, null);
        }
        catch (error)
        {
            logger.error(`Failed to get Partners with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, partners, true);
    };

    /**
     * Handles retrieving all partners by region.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllByRegionHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let partners: IPaginatedResult<IPartner>;

        try
        {
            partners = await this.service.fetchAllByRegion(req.query, null);
        }
        catch (error)
        {
            logger.error(`Failed to get Partners with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, partners, true);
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
            const { data, pages } = outcome as IPaginatedResult<IPartner>;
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
