import { IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import { IBilling } from "../io/IBilling";

export interface BillingManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<IBilling>;

    update(body: {}, options?: FindOptions): Promise<IBilling>;

    delete(params: {}, options?: FindOptions): Promise<IDeleteBody>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IBilling>>;

    fetchById(params: {}, options?: FindOptions): Promise<IBilling>;

    fetchByLocationId(body: {}, options?: FindOptions): Promise<IBilling>;
}
