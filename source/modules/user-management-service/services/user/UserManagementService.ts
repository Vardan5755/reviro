import { Service } from "@common/service/Service";
import { FindOptions } from "sequelize";
import { IUser } from "source/modules/user-management-service/services/io/IUser";

export interface UserManagementService extends Service
{
    create(body: {}): Promise<IUser>;

    update(body: {}): Promise<IUser>;

    fetchById(params: {}, options?: FindOptions): Promise<IUser>;

    fetchAll(options?: FindOptions): Promise<IUser[]>;

    fetchByEmail(params: {}, shouldThrow?: boolean): Promise<IUser>;

    fetchByGoogleId(params: {}, shouldThrow?: boolean): Promise<IUser>;
}
