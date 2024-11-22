import { Service } from "@common/service/Service";
import { PaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import { ICompany } from "./io/ICompany";

export interface CompanyManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ICompany>;

    update(body: {}, options?: FindOptions): Promise<ICompany>;

    fetchById(params: {}, options?: FindOptions): Promise<ICompany>;

    fetchAll(params: {}, options?: FindOptions): Promise<PaginatedResult<ICompany>>;
}
