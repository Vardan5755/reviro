import {
    IServiceData
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {
    IFlattenedInventoryItem
} from "@modules/fulfillment-service/services/item/io/IItem";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface InventoryService
{
    fetchAll(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IPaginatedResult<IFlattenedInventoryItem>>;

    fetchInventoryByIds(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IFlattenedInventoryItem>;
}
