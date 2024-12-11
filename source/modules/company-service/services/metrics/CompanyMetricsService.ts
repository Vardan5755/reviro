import { IById } from "@common/io/ICustomService";
import {
    ICompanyMetrics,
    ICustomerMetrics
} from "@modules/company-service/services/io/IMetrics";
import { FindOptions } from "sequelize";

export interface CompanyMetricsService
{
    create(body: Partial<ICompanyMetrics>, options?: FindOptions): Promise<ICompanyMetrics>;

    update(body: Partial<ICompanyMetrics>, options?: FindOptions): Promise<ICompanyMetrics>;

    fetchById(body: Partial<IById>, options?: FindOptions): Promise<ICompanyMetrics>;

    fetchWithFilters(body: {}, options?: FindOptions): Promise<ICompanyMetrics>;

    fetchCustomerMetrics(body: {}, options?: FindOptions): Promise<ICustomerMetrics>;
}
