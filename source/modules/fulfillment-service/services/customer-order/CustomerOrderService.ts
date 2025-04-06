import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import {
    IServiceData
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {
    IAssignCustomerOrder,
    ICustomerOrder,
    ICustomerOrderStatusUpdate
} from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface CustomerOrderService extends Service
{
    create(body: Partial<ICustomerOrder>, options?: FindOptions, service_data?: IServiceData): Promise<ICustomerOrder>;

    update(body: Partial<ICustomerOrder>, service_data?: IServiceData): Promise<ICustomerOrder>;

    updateStatusesBatch(body: ICustomerOrderStatusUpdate, service_data?: IServiceData): Promise<ICustomerOrder[]>;

    assignBatchesToCustomerOrder(body: IAssignCustomerOrder, service_data?: IServiceData): Promise<ICustomerOrder>;

    delete(body: Partial<IById>, service_data?: IServiceData): Promise<IDeleteBody>;

    fetchById(params: Partial<IById>, options?: FindOptions, service_data?: IServiceData): Promise<ICustomerOrder>;

    fetchAll(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<IPaginatedResult<ICustomerOrder>>;
}
