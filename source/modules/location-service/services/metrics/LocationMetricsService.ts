import { IById, IMetricParams } from "@common/io/ICustomService";
import {
    ILocationMetrics
} from "@modules/company-service/services/io/IMetrics";
import { FindOptions } from "sequelize";

export interface LocationMetricsService
{
    create(body: Partial<ILocationMetrics>, options?: FindOptions): Promise<ILocationMetrics>;

    update(body: Partial<ILocationMetrics>, options?: FindOptions): Promise<ILocationMetrics>;

    fetchById(body: Partial<IById>, options?: FindOptions): Promise<ILocationMetrics>;

    fetchWithFilters(body: Partial<IMetricParams>, options?: FindOptions): Promise<ILocationMetrics>;
}
