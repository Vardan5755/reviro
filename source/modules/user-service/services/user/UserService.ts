import { IById } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import {
    IServiceData
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IUser } from "@modules/user-service/services/io/IUser";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface UserService extends Service
{
    create(body: Partial<IUser>): Promise<IUser>;

    update(body: Partial<IUser>): Promise<IUser>;

    fetchById(params: Partial<IById>, options?: FindOptions, service_data?: IServiceData): Promise<IUser>;

    fetchAll(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IPaginatedResult<IUser>>;

    fetchByEmail(params: {}, shouldThrow?: boolean, options?: FindOptions): Promise<IUser>;

    resendOnboardingEmail(params: Partial<IById>, options?: FindOptions): Promise<IUser>;

    fetchByGoogleId(params: {}, shouldThrow?: boolean): Promise<IUser>;
}
