import { Service } from "../../../common/service/Service";
import { ICompany } from "./io/ICompany";
import { FindOptions } from "sequelize";

export interface CompanyManagementService extends Service
{
    create(body: {}, options?: FindOptions): Promise<ICompany>;

    update(body: {}, options?: FindOptions): Promise<ICompany>;

    fetchById(params: {}, options?: FindOptions): Promise<ICompany>;

    fetchAll(options?: FindOptions): Promise<ICompany[]>;
}
