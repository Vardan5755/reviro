import { IById } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import {
    IGroup
} from "@modules/auth-service/authorization/authorize/io/IGroup";
import {
    IServiceData
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface GroupService extends Service
{
    create(body: Partial<IGroup>): Promise<IGroup>;

    update(body: Partial<IGroup>): Promise<IGroup>;

    fetchById(params: Partial<IById>, options?: FindOptions, service_data?: IServiceData): Promise<IGroup>;

    fetchAll(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IPaginatedResult<IGroup>>;
}
