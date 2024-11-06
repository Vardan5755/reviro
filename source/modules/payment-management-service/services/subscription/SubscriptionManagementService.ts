import { IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { FindOptions } from "sequelize";
import { ISubscription } from "../io/ISubscription";

export interface SubscriptionManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ISubscription>;

    update(body: {}): Promise<ISubscription>;

    delete(params: {}): Promise<IDeleteBody>;

    fetchAll(options?: FindOptions): Promise<ISubscription[]>;

    fetchById(params: {}): Promise<ISubscription>;

    fetchByLocationId(body: {}): Promise<ISubscription>;

    validateOutput(subscription: ISubscription | ISubscription[]): ISubscription | ISubscription[];
}
