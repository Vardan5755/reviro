import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import { ILocation } from "./io/ILocation";

export interface LocationManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ILocation>;

    bulkCreate(body: {}[], options?: FindOptions): Promise<ILocation[]>;

    update(body: {}): Promise<ILocation>;

    fetchById(params: {}): Promise<ILocation>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<ILocation>>;
}
