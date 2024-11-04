import { Service } from "../../../common/service/Service";
import { ICustomer } from "./io/ICustomer";
import { FindOptions } from "sequelize";

export interface CustomerManagementService extends Service
{
    create(body: {}): Promise<ICustomer>;

    update(body: {}): Promise<ICustomer>;

    fetchById(params: {}, options?: FindOptions): Promise<ICustomer>;

    fetchAll(options?: FindOptions): Promise<ICustomer[]>;

    fetchByEmail(params: {}): Promise<ICustomer>;

    fetchByGoogleId(params: {}): Promise<ICustomer>;

    onboardCustomer(params: {}): Promise<ICustomer>;
}
