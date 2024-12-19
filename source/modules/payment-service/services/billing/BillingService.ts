import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";
import { IBilling } from "../io/IBilling";

export interface BillingService extends Service
{
    create(body: Partial<IBilling>, options?: FindOptions): Promise<IBilling>;

    update(body: Partial<IBilling>, options?: FindOptions): Promise<IBilling>;

    delete(params: Partial<IById>, options?: FindOptions): Promise<IDeleteBody>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IBilling>>;

    fetchById(params: Partial<IById>, options?: FindOptions): Promise<IBilling>;

    fetchByLocationId(body: Partial<IById>, options?: FindOptions): Promise<IBilling>;
}
