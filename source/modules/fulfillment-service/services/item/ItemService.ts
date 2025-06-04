import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface ItemService extends Service
{
    create(body: Partial<IItem>, service_data?: IServiceData): Promise<IItem>;

    update(body: Partial<IItem>, service_data?: IServiceData): Promise<IItem>;

    delete(body: Partial<IById>, service_data?: IServiceData): Promise<IDeleteBody>;

    fetchById(params: Partial<IItem>, options?: FindOptions, service_data?: IServiceData): Promise<IItem>;

    fetchAll(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IPaginatedResult<IItem>>;

    triggerStockUpdate(itemIds: string[], itemIdToThresholdQuantityMap: Map<string, number>, partnerId: string, options?: FindOptions): Promise<void>;
}
