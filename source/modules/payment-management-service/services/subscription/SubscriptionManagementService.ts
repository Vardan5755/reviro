import { IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import { ISubscription } from "../io/ISubscription";

export interface SubscriptionManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ISubscription>;

    update(body: {}): Promise<ISubscription>;

    delete(params: {}): Promise<IDeleteBody>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<ISubscription>>;

    fetchById(params: {}): Promise<ISubscription>;

    fetchByLocationId(body: {}): Promise<ISubscription>;
}
