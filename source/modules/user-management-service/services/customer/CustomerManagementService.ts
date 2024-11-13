import { Service } from "@common/service/Service";
import {
    ICustomer
} from "@modules/user-management-service/services/io/ICustomer";
import { FindOptions } from "sequelize";

export interface CustomerManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ICustomer>;

    update(body: {}): Promise<ICustomer>;

    fetchById(params: {}, options?: FindOptions): Promise<ICustomer>;

    fetchAll(options?: FindOptions): Promise<ICustomer[]>;

    fetchByEmail(params: {}, shouldThrow?: boolean): Promise<ICustomer>;

    fetchByGoogleId(params: {}, shouldThrow?: boolean): Promise<ICustomer>;

    onboard(params: {}): Promise<ICustomer>;
}
