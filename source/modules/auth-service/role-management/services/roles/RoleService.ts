import { IById } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface RoleService extends Service
{
    create(body: Partial<IRole>): Promise<IRole>;

    update(body: Partial<IRole>): Promise<IRole>;

    fetchById(params: Partial<IById>, options?: FindOptions): Promise<IRole>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IRole>>;
}
