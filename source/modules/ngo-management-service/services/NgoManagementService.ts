import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import { INgo } from "./io/INgo";

export interface NgoManagementService extends Service
{
    create(body: {}): Promise<INgo>;

    update(body: {}): Promise<INgo>;

    fetchById(params: {}): Promise<INgo>;

    fetchByCompanyId(params: {}): Promise<INgo[]>;

    fetchByLocationId(params: {}): Promise<INgo[]>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<INgo>>;
}
