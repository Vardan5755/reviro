import { InstantiationError } from "@errors/InstantiationError";
import { TemplateController } from "@modules/location-service/controllers/template/TemplateController";
import { IGenerateTemplate } from "@modules/location-service/services/io/ITemplate";
import { IGenerateTemplateGroup } from "@modules/location-service/services/template/generator/io/IGenerator";
import { TemplateServiceImpl } from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import { TemplateService } from "@modules/location-service/services/template/TemplateService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";

/**
 * Controller class for handling template-related operations.
 * This class provides methods to create, delete, retrieve, and assign templates.
 */
export class TemplateControllerImpl implements TemplateController
{
    /**
     * The singleton instance of TemplateController.
     * @private
     */
    private static instance: TemplateController;

    /**
     * The TemplateController instance to use it for template operations.
     * @private
     */
    private readonly service: TemplateService;

    /**
     * Constructs a new TemplateController instance.
     *
     * @param service - The TemplateController instance to use for template operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void, service: TemplateService)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use TemplateController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of TemplateController.
     *
     * @returns The singleton instance of TemplateController.
     */
    public static getInstance(): TemplateController
    {
        if (!TemplateControllerImpl.instance)
        {
            TemplateControllerImpl.instance = new TemplateControllerImpl(Enforce, TemplateServiceImpl.getInstance());
        }

        return TemplateControllerImpl.instance;
    }

    /**
     * Handles retrieving a template by template ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByLocationId: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let templates: IGenerateTemplateGroup;

        try
        {
            templates = await this.service.fetchByLocationId({ ...req.params, ...req.query });
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, templates, false, templates.is_generating ? HttpStatuses.HTTP_STATUS_CREATED : undefined);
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
            const {
                data,
                pages
            } = outcome as IPaginatedResult<IGenerateTemplate>;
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
