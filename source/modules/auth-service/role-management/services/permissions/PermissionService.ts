import { IById } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPermission } from "@modules/auth-service/authorization/authorize/io/IPermission";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";

export interface PermissionService extends Service
{
    create(body: Partial<IPermission>): Promise<IPermission>;

    update(body: Partial<IPermission>): Promise<IPermission>;

    fetchById(params: Partial<IById>, options?: FindOptions): Promise<IPermission>;

    fetchAll(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IPaginatedResult<IPermission>>;
}
