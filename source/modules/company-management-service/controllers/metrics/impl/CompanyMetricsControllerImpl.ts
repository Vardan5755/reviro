import { InstantiationError } from "@errors/InstantiationError";
import {
    CompanyMetricsController
} from "@modules/company-management-service/controllers/metrics/CompanyMetricsController";
import {
    ICompanyMetrics,
    ICustomerMetrics
} from "@modules/company-management-service/services/io/IMetrics";
import {
    CompanyMetricsManagementService
} from "@modules/company-management-service/services/metrics/CompanyMetricsManagementService";
import {
    CompanyMetricsManagementServiceImpl
} from "@modules/company-management-service/services/metrics/impl/CompanyMetricsManagementServiceImpl";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";

/**
 * Controller class for handling companyMetrics metrics-related operations.
 * This class provides methods to create, delete, retrieve, and assign companyMetrics.
 */
export class CompanyMetricsControllerImpl implements CompanyMetricsController
{
    /**
     * The singleton instance of `CompanyMetricsController`.
     *
     * @private
     */
    private static instance: CompanyMetricsController;

    /**
     * The CompanyMetricsManagementService instance to use for companyMetrics operations.
     *
     * @private
     */
    private service: CompanyMetricsManagementService;

    /**
     * Constructs a new CompanyMetricsController instance.
     *
     * @param service - The CompanyMetricsManagementService instance to use for companyMetrics operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: CompanyMetricsManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyMetricsController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of CompanyMetricsController.
     *
     * @returns The singleton instance of CompanyMetricsController.
     */
    public static getInstance(): CompanyMetricsController
    {
        if (!CompanyMetricsControllerImpl.instance)
        {
            CompanyMetricsControllerImpl.instance = new CompanyMetricsControllerImpl(CompanyMetricsManagementServiceImpl.getInstance(), Enforce);
        }

        return CompanyMetricsControllerImpl.instance;
    }

    /**
     * Handles retrieving a companyMetrics by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let companyMetric: ICompanyMetrics;

        try
        {
            companyMetric = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, companyMetric);
    };

    /**
     * Handles retrieving companyMetrics with filters.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchWithFiltersHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let companyMetrics: ICompanyMetrics;

        try
        {
            companyMetrics = await this.service.fetchWithFilters({ ...req.query, ...req.params });
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, companyMetrics);
    };

    public fetchCustomerMetricsHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let companyMetrics: ICustomerMetrics;

        try
        {
            companyMetrics = await this.service.fetchCustomerMetrics({ ...req.params, ...req.query });
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, companyMetrics);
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
            const {
                data,
                pages
            } = outcome as IPaginatedResult<ICompanyMetrics>;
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
