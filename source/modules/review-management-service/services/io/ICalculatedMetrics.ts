import {
    ICompanyMetrics,
    ILocationMetrics
} from "@modules/company-management-service/services/io/IMetrics";

export interface ICalculatedMetrics
{
    companyMetrics: Record<string, Partial<ICompanyMetrics>>;
    locationMetrics: Record<string, Partial<ILocationMetrics>>;
}
