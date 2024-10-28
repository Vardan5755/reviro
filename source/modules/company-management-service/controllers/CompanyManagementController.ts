import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";
import { createLogger } from "../../../utils/logger/Log";
import { ServiceResponse } from "../../../utils/response/ServiceResponse";
import { CompanyManagementService } from "../services/CompanyManagementService";
import { ICompany } from "../services/io/ICompany";
import { HttpError } from "../../../errors/HttpError";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling company-related operations.
 * This class provides methods to create, delete, retrieve, and assign companies.
 */
export class CompanyManagementController
{
    private static instance: CompanyManagementController;
    private service: CompanyManagementService;

    /**
     * Constructs a new CompanyManagementController instance.
     *
     * @param service - The CompanyManagementService instance to use for company operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: CompanyManagementService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use CompanyManagementController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of CompanyManagementController.
     *
     * @returns The singleton instance of CompanyManagementController.
     */
    public static getInstance(): CompanyManagementController
    {
        if (!CompanyManagementController.instance)
        {
            CompanyManagementController.instance = new CompanyManagementController(CompanyManagementService.getInstance(), Enforce);
        }

        return CompanyManagementController.instance;
    }

    /**
     * Handles the creation of a new company.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createCompanyHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let company: ICompany;

        try
        {
            company = await this.service.createCompany(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create company with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, company, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a company.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public deleteCompanyHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: { id: string; deleteCount: number };

        try
        {
            deleteBody = await this.service.deleteCompany({ id: req.params.id });
        }
        catch (error)
        {
            next(error);

            return;
        }

        if (!deleteBody.deleteCount)
        {
            this.handleNotFound(res, deleteBody.id);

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
    public updateCompanyHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let company: ICompany;

        try
        {
            company = await this.service.updateCompany({ ...req.body, ...req.params });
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
    public getCompanyByIdHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let company: ICompany;

        try
        {
            company = await this.service.getCompanyById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        if (!company)
        {
            this.handleNotFound(res, req.params.id);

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
    public getCompanyHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let companies: ICompany[];

        try
        {
            companies = await this.service.getCompanies(false);
        }
        catch (error)
        {
            logger.error(`Failed to get Companys with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, companies);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param status - The HTTP status code to set.
     */
    private handleSuccessResponse(res: Response, outcome: {}, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        new ServiceResponse(res)
            .setStatus(status)
            .setOutcome(outcome)
            .send();
    };

    /**
     * Handles the case when a company is not found.
     *
     * @param res - The response object.
     * @param id - The ID of the company.
     */
    private handleNotFound(res: Response, id?: string): void
    {
        const httpError: HttpError = new HttpError(HttpError.NOT_FOUND, `Company with id ${id} not found`);
        new ServiceResponse(res, false)
            .setStatus(HttpStatuses.HTTP_STATUS_NOT_FOUND)
            .setOutcome(httpError)
            .send();
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
