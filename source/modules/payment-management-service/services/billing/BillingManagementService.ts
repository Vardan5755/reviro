import { Service } from "../../../../common/service/Service";
import { FindOptions } from "sequelize";
import { IBilling } from "../io/IBilling";
import { IDeleteBody } from "../../../../common/io/ICustomService";

export interface BillingManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<IBilling>;

    update(body: {}, options?: FindOptions): Promise<IBilling>;

    delete(params: {}, options?: FindOptions): Promise<IDeleteBody>;

    fetchAll(options?: FindOptions): Promise<IBilling[]>;

    fetchById(params: {}, options?: FindOptions): Promise<IBilling>;

    fetchByLocationId(body: {}, options?: FindOptions): Promise<IBilling>;

    validateOutput(subscription: IBilling | IBilling[]): IBilling | IBilling[];
}
