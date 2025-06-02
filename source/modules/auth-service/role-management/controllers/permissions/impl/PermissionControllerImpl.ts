import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import { IPermission } from "@modules/auth-service/authorization/authorize/io/IPermission";
import { IServiceData, IVerifiedRequest } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { PermissionController } from "@modules/auth-service/role-management/controllers/permissions/PermissionController";
import {
    PermissionServiceImpl
} from "@modules/auth-service/role-management/services/permissions/impl/PermissionsServiceImpl";
import { PermissionService } from "@modules/auth-service/role-management/services/permissions/PermissionService";
import { AuthUtils } from "@utils/auth/AuthUtils";
import { CustomRequest } from "@utils/http/CustomRequest";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling permission-related operations.
 * This class provides methods to create, delete, retrieve, and assign permissions.
 */
export class PermissionControllerImpl implements PermissionController
{
    /**
     * The singleton instance of PermissionController.
     * @private
     */
    private static instance: PermissionController;

    /**
     * The PermissionService instance to use for permission operations.
     * @private
     */
    private readonly service: PermissionService;

    /**
     * Constructs a new PermissionController instance.
     *
     * @param service - The PermissionService instance to use for permission operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: PermissionService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PermissionController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of PermissionController.
     *
     * @returns The singleton instance of PermissionController.
     */
    public static getInstance(): PermissionController
    {
        if (!PermissionControllerImpl.instance)
        {
            PermissionControllerImpl.instance = new PermissionControllerImpl(PermissionServiceImpl.getInstance(), Enforce);
        }

        return PermissionControllerImpl.instance;
    }

    /**
     * Handles the creation of a new permission.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let permission: IPermission;

        try
        {
            permission = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create permission with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, permission, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a permission.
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
     * Handles updating a permission.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let permission: IPermission;

        try
        {
            permission = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update permission with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, permission);
    };

    /**
     * Handles retrieving a permission by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let permission: IPermission;

        try
        {
            permission = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, permission);
    };

    /**
     * Handles retrieving all permissions.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let permissions: IPaginatedResult<IPermission>;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            permissions = <IPaginatedResult<IPermission>> await this.service.fetchAll(req.query, {}, service_data);
            permissions.data = AuthUtils.filterRestrictedData<IPermission>(
                permissions.data,
                service_data.verified_user,
                (): IPermission[] => permissions.data.filter((item: IPermission): boolean => item.is_editable !== false)
            );
        }
        catch (error)
        {
            logger.error(`Failed to get permissions with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, permissions, true);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param pagination - Whether to paginate the response.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        const serviceResponse: ServiceResponse = new ServiceResponse(res)
            .setStatus(status);

        if (pagination)
        {
            const { data, pages } = outcome as IPaginatedResult<IPermission>;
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
