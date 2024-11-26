import {
    IReview
} from "@modules/review-management-service/services/io/IReview";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

export class MetricUtils
{
    /**
     * Calculates metrics dynamically based on reviews and a mapping of IDs.
     *
     * @param newReviews - The new reviews to use for mapping.
     * @param idMapping - A map of review entity IDs (e.g., location_id) to a higher-level ID (e.g., company_id or location_id).
     * @param defaultMetrics - The default structure for initializing metrics.
     * @param updateLogic - A function that defines how to update the metrics based on a review.
     * @returns A record of metrics grouped by the mapped entity ID.
     * @private
     */
    public static calculateMetrics<T extends Record<string, any>>(
        newReviews: IReview[],
        idMapping: Map<string, string>,
        defaultMetrics: T,
        updateLogic: (metrics: T, review: IReview) => void
    ): Record<string, T>
    {
        return newReviews.reduce((metrics: Record<string, T>, review: IReview): Record<string, T> =>
        {
            const entityId: string = idMapping.get(review.location_id);

            if (!entityId)
            {
                logger.error(`No entity found for location_id: ${review.location_id}`);

                return metrics;
            }

            if (!metrics[entityId])
            {
                metrics[entityId] = { ...defaultMetrics };
            }

            updateLogic(metrics[entityId], review);

            return metrics;
        }, {} as Record<string, T>);
    }
}
