import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IGroup } from "@modules/auth-service/authorization/authorize/io/IGroup";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface GroupService extends Service
{
    create(body: Partial<IGroup>, options?: FindOptions, service_data?: IServiceData): Promise<IGroup>;

    update(body: Partial<IGroup>, options?: FindOptions, service_data?: IServiceData): Promise<IGroup>;

    delete(body: Partial<IById>, service_data?: IServiceData): Promise<IDeleteBody>;

    fetchById(params: Partial<IById>, options?: FindOptions, service_data?: IServiceData): Promise<IGroup>;

    fetchAll(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IPaginatedResult<IGroup>>;
}
