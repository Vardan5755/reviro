import { Service } from "@common/service/Service";
import {
    IServiceData
} from "@modules/authentication-management-service/authorization/authorize/io/IVerifiedRequest";
import {
    ICustomer
} from "@modules/user-management-service/services/io/ICustomer";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";

export interface CustomerManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ICustomer>;

    update(body: {}): Promise<ICustomer>;

    fetchById(params: {}, options?: FindOptions): Promise<ICustomer>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<ICustomer>>;

    fetchByEmail(params: {}, shouldThrow?: boolean): Promise<ICustomer>;

    fetchByGoogleId(params: {}, shouldThrow?: boolean): Promise<ICustomer>;

    onboard(params: {}, service_data?: IServiceData): Promise<ICustomer>;
}
