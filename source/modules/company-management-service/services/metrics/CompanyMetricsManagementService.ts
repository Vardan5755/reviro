import { FindOptions } from "sequelize";
import {
    ICompanyMetrics
} from "source/modules/company-management-service/services/io/ICompanyMetrics";

export interface CompanyMetricsManagementService
{
    create(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;

    update(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;

    fetchById(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;

    updateOrCreate(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;

    calculateCustomerMetrics(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;
}
