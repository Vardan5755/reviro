import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import {
    IServiceData,
    IUserProfile,
    IVerifiedRequest
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { RoleController } from "@modules/auth-service/role-management/controllers/roles/RoleController";
import { RoleServiceImpl } from "@modules/auth-service/role-management/services/roles/impl/RoleServiceImpl";
import { RoleService } from "@modules/auth-service/role-management/services/roles/RoleService";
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
 * Controller class for handling role-related operations.
 * This class provides methods to create, delete, retrieve, and assign roles.
 */
export class RoleControllerImpl implements RoleController
{
    /**
     * The singleton instance of RoleController.
     * @private
     */
    private static instance: RoleController;

    /**
     * The RoleService instance to use for role operations.
     * @private
     */
    private readonly service: RoleService;

    /**
     * Constructs a new RoleController instance.
     *
     * @param service - The RoleService instance to use for role operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: RoleService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RoleController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of RoleController.
     *
     * @returns The singleton instance of RoleController.
     */
    public static getInstance(): RoleController
    {
        if (!RoleControllerImpl.instance)
        {
            RoleControllerImpl.instance = new RoleControllerImpl(RoleServiceImpl.getInstance(), Enforce);
        }

        return RoleControllerImpl.instance;
    }

    /**
     * Handles the creation of a new role.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let role: IRole;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            role = await this.service.create(req.body, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to create role with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, role, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a role.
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
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            deleteBody = await this.service.delete(req.params, service_data);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, deleteBody);
    };

    /**
     * Handles updating a role.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let role: IRole;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            role = await this.service.update({ ...req.body, ...req.params }, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to update role with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, role);
    };

    /**
     * Handles retrieving a role by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let role: IRole;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            role = await this.service.fetchById(req.params, {}, service_data);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, role);
    };

    /**
     * Handles retrieving all roles.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let roles: IPaginatedResult<IRole>;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            roles = <IPaginatedResult<IRole>> await this.service.fetchAll(req.query, {}, service_data);

            const user: IUserProfile = service_data.verified_user;
            roles.data = AuthUtils.filterRestrictedData<IRole>(
                roles.data,
                user,
                (): IRole[] => roles.data.filter((item: IRole): boolean => item.is_editable !== false)
            );
        }
        catch (error)
        {
            logger.error(`Failed to get roles with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, roles, true);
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
            const { data, pages } = outcome as IPaginatedResult<IRole>;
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
