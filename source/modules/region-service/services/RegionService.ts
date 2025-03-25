import { IById, IDeleteBody } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IRegion } from "@modules/region-service/services/io/IRegion";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface RegionService extends Service
{
    create(body: Partial<IRegion>): Promise<IRegion>;

    update(body: Partial<IRegion>): Promise<IRegion>;

    delete(body: Partial<IById>): Promise<IDeleteBody>;

    fetchById(params: Partial<IRegion>, options?: FindOptions): Promise<IRegion>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IRegion>>;
}
