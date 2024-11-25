import { IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import { IShipping } from "../io/IShipping";

export interface ShippingManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<IShipping>;

    update(body: {}): Promise<IShipping>;

    delete(params: {}): Promise<IDeleteBody>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IShipping>>;

    fetchById(params: {}): Promise<IShipping>;

    fetchByLocationId(body: {}): Promise<IShipping>;
}
