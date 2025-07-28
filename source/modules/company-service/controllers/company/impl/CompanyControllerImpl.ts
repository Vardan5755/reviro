import { IDeleteBody, IOldestDate } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import {
    CompanyController
} from "@modules/company-service/controllers/company/CompanyController";
import {
    CompanyService
} from "@modules/company-service/services/company/CompanyService";
import {
    CompanyServiceImpl
} from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling company-related operations.
 * This class provides methods to create, delete, retrieve, and assign companies.
 */
export class CompanyControllerImpl implements CompanyController
{
    /**
     * The singleton instance of `CompanyController`.
     * @private
     */
    private static instance: CompanyController;

    /**
     * The CompanyService instance.
     * @private
     */
    private service: CompanyService;

    /**
     * Constructs a new CompanyController instance.
     *
     * @param service - The CompanyService instance to use for company operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: CompanyService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of CompanyController.
     *
     * @returns The singleton instance of CompanyController.
     */
    public static getInstance(): CompanyController
    {
        if (!CompanyControllerImpl.instance)
        {
            CompanyControllerImpl.instance = new CompanyControllerImpl(CompanyServiceImpl.getInstance(), Enforce);
        }

        return CompanyControllerImpl.instance;
    }

    /**
     * Handles the creation of a new company.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let company: ICompany;

        try
        {
            company = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create company with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, company, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a company.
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
     * Handles updating a company.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let company: ICompany;

        try
        {
            company = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update company with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, company);
    };

    /**
     * Handles retrieving a company by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let company: ICompany;

        try
        {
            company = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, company);
    };

    /**
     * Handles retrieving all companies.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let companies: IPaginatedResult<ICompany>;

        try
        {
            companies = await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, companies, true);
    };

    /**
     * Handles retrieving a customer's oldest review by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */

    public fetchOldestReviewDateByCustomerIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let oldestDate: IOldestDate;

        try
        {
            oldestDate = await this.service.fetchOldestReviewDateByCustomerId(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, oldestDate);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param pagination - A flag indicating whether to include pagination data.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        const serviceResponse: ServiceResponse = new ServiceResponse(res)
            .setStatus(status);

        if (pagination)
        {
            const { data, pages } = outcome as IPaginatedResult<ICompany>;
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
