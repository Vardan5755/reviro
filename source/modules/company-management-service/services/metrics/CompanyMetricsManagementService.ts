import {
    ICompanyMetrics,
    ICustomerMetrics
} from "@modules/company-management-service/services/io/IMetrics";
import { FindOptions } from "sequelize";

export interface CompanyMetricsManagementService
{
    create(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;

    update(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;

    fetchById(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;

    fetchWithFilters(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;

    fetchCustomerMetrics(body: {}, options?: FindOptions): Promise<ICustomerMetrics>;
}
