import { IById } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";
import { INgo } from "./io/INgo";

export interface NgoService extends Service
{
    create(body: Partial<INgo>): Promise<INgo>;

    update(body: Partial<INgo>): Promise<INgo>;

    fetchById(params: Partial<IById>): Promise<INgo>;

    fetchByCompanyId(params: Partial<IById>): Promise<INgo[]>;

    fetchByLocationId(params: Partial<IById>): Promise<INgo[]>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<INgo>>;
}
