import { Service } from "@common/service/Service";
import {
    ILocation
} from "@modules/location-management-service/services/io/ILocation";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";

export interface LocationManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ILocation>;

    bulkCreate(body: {}[], options?: FindOptions): Promise<ILocation[]>;

    update(body: {}): Promise<ILocation>;

    fetchById(params: {}): Promise<ILocation>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<ILocation>>;
}
