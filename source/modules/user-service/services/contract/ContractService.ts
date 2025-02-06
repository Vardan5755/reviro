import { IById } from "@common/io/ICustomService";
import { IContract } from "@modules/user-service/services/io/IContract";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface ContractService
{
    create(body: Partial<IContract>, options?: FindOptions): Promise<IContract>;

    fetchById(params: Partial<IById>, options?: FindOptions): Promise<IContract>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IContract>>;

    fetchByEmail(params: {}, shouldThrow?: boolean, options?: FindOptions): Promise<IContract>;
}
