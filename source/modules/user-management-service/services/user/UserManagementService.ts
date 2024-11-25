import { Service } from "@common/service/Service";
import { IUser } from "@modules/user-management-service/services/io/IUser";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";

export interface UserManagementService extends Service
{
    create(body: {}): Promise<IUser>;

    update(body: {}): Promise<IUser>;

    fetchById(params: {}, options?: FindOptions): Promise<IUser>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IUser>>;

    fetchByEmail(params: {}, shouldThrow?: boolean): Promise<IUser>;

    fetchByGoogleId(params: {}, shouldThrow?: boolean): Promise<IUser>;
}
