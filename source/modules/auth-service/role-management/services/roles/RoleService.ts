import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface RoleService extends Service
{
    create(body: Partial<IRole>, options?: FindOptions, service_data?: IServiceData): Promise<IRole>;

    update(body: Partial<IRole>, options?: FindOptions, service_data?: IServiceData): Promise<IRole>;

    delete(body: Partial<IById>, service_data?: IServiceData): Promise<IDeleteBody>;

    fetchById(params: Partial<IById>, options?: FindOptions, service_data?: IServiceData): Promise<IRole>;

    fetchAll(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IPaginatedResult<IRole>>;
}
