import { Service } from "../../../common/service/Service";
import { ICompany } from "./io/ICompany";
import { FindOptions } from "sequelize";

export interface CompanyManagementService extends Service
{
    create(body: {}): Promise<ICompany>;

    update(body: {}): Promise<ICompany>;

    fetchById(params: {}): Promise<ICompany>;

    fetchAll(options?: FindOptions): Promise<ICompany[]>;
}
