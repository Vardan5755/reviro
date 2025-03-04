import { IById } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";
import { IGroup } from "@modules/auth-service/authorization/authorize/io/IGroup";

export interface GroupService extends Service
{
    create(body: Partial<IGroup>): Promise<IGroup>;

    update(body: Partial<IGroup>): Promise<IGroup>;

    fetchById(params: Partial<IById>, options?: FindOptions): Promise<IGroup>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IGroup>>;
}
