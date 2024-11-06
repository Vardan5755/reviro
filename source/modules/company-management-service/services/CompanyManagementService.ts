import { Service } from "@common/service/Service";
import { FindOptions } from "sequelize";
import { ICompany } from "./io/ICompany";

export interface CompanyManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ICompany>;

    update(body: {}, options?: FindOptions): Promise<ICompany>;

    fetchById(params: {}, options?: FindOptions): Promise<ICompany>;

    fetchAll(options?: FindOptions): Promise<ICompany[]>;
}
