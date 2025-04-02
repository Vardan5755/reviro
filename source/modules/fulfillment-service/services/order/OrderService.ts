import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import {
    IServiceData
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IOrder } from "@modules/fulfillment-service/services/order/io/IOrder";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface OrderService extends Service
{
    create(body: Partial<IOrder>, service_data?: IServiceData): Promise<IOrder>;

    update(body: Partial<IOrder>, service_data?: IServiceData): Promise<IOrder>;

    delete(body: Partial<IById>, service_data?: IServiceData): Promise<IDeleteBody>;

    fetchById(params: Partial<IOrder>, options?: FindOptions, service_data?: IServiceData): Promise<IOrder>;

    fetchAll(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IPaginatedResult<IOrder>>;

    sendOrderZipEmail(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<void>;
}
