import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import { IGroup } from "@modules/auth-service/authorization/authorize/io/IGroup";
import {
    IServiceData,
    IUserProfile,
    IVerifiedRequest
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { GroupController } from "@modules/auth-service/role-management/controllers/groups/GroupController";
import { GroupService } from "@modules/auth-service/role-management/services/groups/GroupService";
import { GroupServiceImpl } from "@modules/auth-service/role-management/services/groups/impl/GroupServiceImpl";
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
 * Controller class for handling group-related operations.
 * This class provides methods to create, delete, retrieve, and assign groups.
 */
export class GroupControllerImpl implements GroupController
{
    /**
     * The singleton instance of GroupController.
     * @private
     */
    private static instance: GroupController;

    /**
     * The GroupService instance to use for group operations.
     * @private
     */
    private readonly service: GroupService;

    /**
     * Constructs a new GroupController instance.
     *
     * @param service - The GroupService instance to use for group operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: GroupService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use GroupController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of GroupController.
     *
     * @returns The singleton instance of GroupController.
     */
    public static getInstance(): GroupController
    {
        if (!GroupControllerImpl.instance)
        {
            GroupControllerImpl.instance = new GroupControllerImpl(GroupServiceImpl.getInstance(), Enforce);
        }

        return GroupControllerImpl.instance;
    }

    /**
     * Handles the creation of a new group.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let group: IGroup;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            group = await this.service.create(req.body, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to create group with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, group, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the deletion of a group.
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
     * Handles updating a group.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let group: IGroup;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            group = await this.service.update({ ...req.body, ...req.params }, {}, service_data);
        }
        catch (error)
        {
            logger.error(`Failed to update group with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, group);
    };

    /**
     * Handles retrieving a group by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let group: IGroup;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            group = await this.service.fetchById(req.params, {}, service_data);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, group);
    };

    /**
     * Handles retrieving all groups.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let groups: IPaginatedResult<IGroup>;

        try
        {
            const service_data: IServiceData = (<IVerifiedRequest>req).service_data;

            groups = <IPaginatedResult<IGroup>> await this.service.fetchAll(req.query, {}, service_data);

            const user: IUserProfile = service_data.verified_user;
            groups.data = AuthUtils.filterRestrictedData<IGroup>(
                groups.data,
                user,
                (): IGroup[] => groups.data.filter((item: IGroup): boolean => item.is_editable !== false)
            );
        }
        catch (error)
        {
            logger.error(`Failed to get groups with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, groups, true);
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
            const { data, pages } = outcome as IPaginatedResult<IGroup>;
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
