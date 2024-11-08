import { Service } from "@common/service/Service";
import { FindOptions } from "sequelize";
import { ICustomer } from "./io/ICustomer";

export interface CustomerManagementService extends Service
{
    create(body: {}): Promise<ICustomer>;

    update(body: {}): Promise<ICustomer>;

    fetchById(params: {}, options?: FindOptions): Promise<ICustomer>;

    fetchAll(options?: FindOptions): Promise<ICustomer[]>;

    fetchByEmail(params: {}, shouldThrow?: boolean): Promise<ICustomer>;

    fetchByGoogleId(params: {}, shouldThrow?: boolean): Promise<ICustomer>;

    onboard(params: {}): Promise<ICustomer>;
}
