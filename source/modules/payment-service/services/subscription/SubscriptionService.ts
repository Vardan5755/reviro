import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";
import { ISubscription } from "../io/ISubscription";

export interface SubscriptionService extends Service
{
    create(body: Partial<ISubscription>, options?: FindOptions): Promise<ISubscription>;

    update(body: Partial<ISubscription>): Promise<ISubscription>;

    delete(params: Partial<IById>): Promise<IDeleteBody>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<ISubscription>>;

    fetchById(params: Partial<IById>): Promise<ISubscription>;

    fetchByLocationId(body: Partial<IById>): Promise<ISubscription>;
}
