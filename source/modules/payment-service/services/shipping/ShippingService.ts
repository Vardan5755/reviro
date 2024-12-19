import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";
import { IShipping } from "../io/IShipping";

export interface ShippingService extends Service
{
    create(body: Partial<IShipping>, options?: FindOptions): Promise<IShipping>;

    update(body: Partial<IShipping>): Promise<IShipping>;

    delete(params: Partial<IById>): Promise<IDeleteBody>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IShipping>>;

    fetchById(params: Partial<IById>): Promise<IShipping>;

    fetchByLocationId(body: Partial<IById>): Promise<IShipping>;
}
