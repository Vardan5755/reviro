import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import {
    IPartner
} from "@modules/fulfillment-service/services/partner/io/IPartner";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface PartnerService extends Service
{
    create(body: Partial<IPartner>): Promise<IPartner>;

    update(body: Partial<IPartner>): Promise<IPartner>;

    delete(body: Partial<IById>): Promise<IDeleteBody>;

    fetchById(params: Partial<IPartner>, options?: FindOptions): Promise<IPartner>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IPartner>>;

    fetchAllByRegion(params: {}, options?: FindOptions): Promise<IPaginatedResult<IPartner>>;
}
