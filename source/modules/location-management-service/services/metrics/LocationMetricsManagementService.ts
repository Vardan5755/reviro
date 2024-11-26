import {
    ILocationMetrics
} from "@modules/company-management-service/services/io/IMetrics";
import { FindOptions } from "sequelize";

export interface LocationMetricsManagementService
{
    create(body: {}, options?: FindOptions): Promise<ILocationMetrics>;

    update(body: {}, options?: FindOptions): Promise<ILocationMetrics>;

    fetchById(body: {}, options?: FindOptions): Promise<ILocationMetrics>;

    updateOrCreate(body: {}, options?: FindOptions): Promise<ILocationMetrics>;

    calculateCompanyMetrics(body: {}, options?: FindOptions): Promise<ILocationMetrics>;
}
