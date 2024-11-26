import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import {
    ICompany
} from "source/modules/company-management-service/services/io/ICompany";

export interface CompanyManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ICompany>;

    update(body: {}, options?: FindOptions): Promise<ICompany>;

    fetchById(params: {}, options?: FindOptions): Promise<ICompany>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<ICompany>>;
}
