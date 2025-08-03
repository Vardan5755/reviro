import Company from "@config/db/models/Company";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import CustomerMetrics from "@config/db/models/CustomerMetrics";
import LocationMetrics from "@config/db/models/LocationMetrics";
import { PostgresManager } from "@config/db/PostgresManager";
import {
    IChartData,
    ICompanyMetrics,
    ICustomerMetrics,
    ILocationMetrics
} from "@modules/company-service/services/io/IMetrics";
import { Consumer } from "@modules/notification-service/messaging/rabbit/io/Consumer";
import { MessageValidator } from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import { IReview } from "@modules/review-service/services/io/IReview";
import { ReviewConstants } from "@modules/review-service/services/io/ReviewConstants";
import { NumberFormatter } from "@utils/formatter/number/NumberFormatter";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import { ChannelWrapper } from "amqp-connection-manager";
import { Message } from "amqplib";
import { ValidationResult } from "joi";
import pino from "pino";
import { ModelStatic, Op, Transaction } from "sequelize";

const logger: pino.Logger = createLogger(module);

/**
 * Handler for metric command messages.
 */
export class MetricsCommandHandler implements Consumer
{
    /**
     * Singleton instance of the MetricsCommandHandler class.
     * @private
     */
    private static instance: MetricsCommandHandler;

    /**
     * Constructor for the MetricsCommandHandler class.
     * @param channel The channel wrapper.
     * @private
     */
    private constructor(private channel: ChannelWrapper)
    {
    }

    /**
     * Returns the singleton instance of MetricsCommandHandler.
     *
     * @param channel The channel wrapper.
     */
    public static getInstance(channel: ChannelWrapper): MetricsCommandHandler
    {
        if (!MetricsCommandHandler.instance)
        {
            MetricsCommandHandler.instance = new MetricsCommandHandler(channel);
        }

        return MetricsCommandHandler.instance;
    }

    /**
     * Handles a metric command message.
     *
     * @param message The message.
     */
    public async handle(message: Message): Promise<void>
    {
        if (!message)
        {
            this.channel.ack(message);

            return;
        }

        const messageData: {} = StringFormatter.toJson(message.content.toString());
        const validation: ValidationResult = MessageValidator.validateUpdateMetrics(messageData);

        if (validation.error)
        {
            logger.error(`MetricsCommandHandler: Invalid message data: ${validation.error.message}`);
            this.channel.nack(message);

            return;
        }

        // TODO: Handle duplicate messages and ensure exactly-once processing

        const transaction = await PostgresManager.getInstance().sequelize.transaction();
        try
        {
            const locationMetricsMap: Map<string, ILocationMetrics | ICompanyMetrics> = this.aggregateMetrics(validation.value, "location_id");
            const companyMetricsMap: Map<string, ILocationMetrics | ICompanyMetrics> = this.aggregateMetrics(validation.value, "company_id");

            await this.mergeAndUpsertMetrics(LocationMetrics, locationMetricsMap, "location_id", transaction);
            await this.mergeAndUpsertMetrics(CompanyMetrics, companyMetricsMap, "company_id", transaction);

            const customerMetricsMap: Map<string, ICompanyMetrics> = await this.aggregateCustomerMetrics(companyMetricsMap, transaction);
            await this.mergeAndUpsertMetrics(CustomerMetrics, customerMetricsMap, "customer_id", transaction);

            await transaction.commit();

            this.channel.ack(message);
        }
        catch (error)
        {
            logger.error({
                msg: "Error handling metrics command",
                error: {
                    message: error.message,
                    stack: error.stack,
                    name: error.name,
                    full: error
                }
            });

            await transaction.rollback();
            logger.error("Transaction rolled back due to error");
            this.channel.nack(message);
        }
    }


    private mergeMetrics(
        a: ILocationMetrics | ICompanyMetrics,
        b: ILocationMetrics | ICompanyMetrics
    ): ILocationMetrics | ICompanyMetrics {
        return {
            total_reviews: (Number(a.total_reviews) || 0) + (Number(b.total_reviews) || 0),
            total_good: (Number(a.total_good) || 0) + (Number(b.total_good) || 0),
            total_bad: (Number(a.total_bad) || 0) + (Number(b.total_bad) || 0),
            rating_sum: (Number(a.rating_sum) || 0) + (Number(b.rating_sum) || 0),
            chart_data: this.mergeChartData(a.chart_data || [], b.chart_data || []),
            total_trees: (Number(a.total_trees) || 0) + (Number(b.total_trees) || 0),
        };
    }

    /**
     * Merges and upserts metrics.
     *
     * @param model - The model to use.
     * @param metricsMap - The metrics map.
     * @param idKey - The key to use for the id.
     * @param transaction - The transaction.
     * @param batchSize - The batch size.
     * @private
     */
    private async mergeAndUpsertMetrics(
        model: ModelStatic<LocationMetrics | CompanyMetrics | CustomerMetrics>,
        metricsMap: Map<string, ILocationMetrics | ICompanyMetrics>,
        idKey: "location_id" | "company_id" | "customer_id",
        transaction: Transaction,
        batchSize: number = 500
    ): Promise<void> {
        // Step 1: Accumulate all partial metrics per ID into a global map
        const accumulatedMetricsMap = new Map<string, ILocationMetrics | ICompanyMetrics>();

        for (const [id, metrics] of metricsMap.entries()) {
            const existing = accumulatedMetricsMap.get(id);
            if (existing) {
                accumulatedMetricsMap.set(id, this.mergeMetrics(existing, metrics));
            } else {
                accumulatedMetricsMap.set(id, metrics);
            }
        }

        // Step 2: Maintain a map to cache existing DB records to avoid redundant fetches
        const existingMetricsMap = new Map<string, ILocationMetrics | ICompanyMetrics | ICustomerMetrics>();

        // Step 3: Process accumulated metrics in batches
        const allIds = Array.from(accumulatedMetricsMap.keys());
        for (let i = 0; i < allIds.length; i += batchSize) {
            const batchIds = allIds.slice(i, i + batchSize);
            const batchMetricsMap = new Map(batchIds.map(id => [id, accumulatedMetricsMap.get(id)!]));
            await this.processBatch(model, batchMetricsMap, idKey, existingMetricsMap, transaction);
        }
    }

    /**
     * Processes a batch of metrics.
     *
     * @param model - The Sequelize model to use (LocationMetrics, CompanyMetrics, or CustomerMetrics).
     * @param metricsMap - A map of new metric values keyed by their corresponding ID.
     * @param idKey - The key to use for the ID field (e.g., 'location_id', 'company_id', or 'customer_id').
     * @param existingMetricsMap - A shared map that accumulates existing metric records across all batches.
     * @param transaction - The database transaction used for consistency.
     * @private
     */
    private async processBatch(
        model: ModelStatic<LocationMetrics | CompanyMetrics | CustomerMetrics>,
        metricsMap: Map<string, ILocationMetrics | ICompanyMetrics>,
        idKey: "location_id" | "company_id" | "customer_id",
        existingMetricsMap: Map<string, ILocationMetrics | ICompanyMetrics | ICustomerMetrics>,
        transaction: Transaction
    ): Promise<void> {
        const ids: string[] = Array.from(metricsMap.keys());
        const idsToFetch = ids.filter(id => !existingMetricsMap.has(id));

        if (idsToFetch.length > 0) {
            const existingMetrics = await model.findAll({
                where: { [idKey]: { [Op.in]: idsToFetch } },
                transaction
            });

            for (const metric of existingMetrics) {
                existingMetricsMap.set(metric[idKey], metric.toJSON());
            }
        }

        const upsertData: any[] = [];

        for (const [id, newMetrics] of metricsMap.entries()) {
            const existing = existingMetricsMap.get(id);

            let total_reviews = Number(newMetrics.total_reviews) || 0;
            let total_good = Number(newMetrics.total_good) || 0;
            let total_bad = Number(newMetrics.total_bad) || 0;
            let rating_sum = Number(newMetrics.rating_sum) || 0;
            let chart_data = newMetrics.chart_data || [];
            let total_trees = Number(newMetrics.total_trees) || 0;

            // Merge with existing DB values if available
            if (existing) {
                total_reviews += Number(existing.total_reviews) || 0;
                total_good += Number(existing.total_good) || 0;
                total_bad += Number(existing.total_bad) || 0;
                rating_sum += (Number(existing.rating) || 0) * (Number(existing.total_reviews) || 0);
                total_trees += Number(existing.total_trees) || 0;
                chart_data = this.mergeChartData(existing.chart_data || [], newMetrics.chart_data || []);
            }

            const rating = total_reviews > 0
                ? NumberFormatter.toDecimal(rating_sum / total_reviews)
                : 0;

            const record = {
                [idKey]: id,
                total_reviews,
                total_good,
                total_bad,
                rating,
                chart_data,
                total_trees
            };

            upsertData.push(record);

            // Update cache so subsequent batches use fresh totals
            existingMetricsMap.set(id, record);
        }

        await model.bulkCreate(upsertData, {
            updateOnDuplicate: [
                "total_reviews",
                "total_good",
                "total_bad",
                "rating",
                "chart_data",
                "total_trees"
            ],
            transaction
        });
    }

    /**
     * Aggregates metrics from reviews.
     *
     * @param reviews - The reviews.
     * @param idKey - The key to use for the id.
     * @private
     */
    private aggregateMetrics(reviews: IReview[], idKey: "location_id" | "company_id"): Map<string, ILocationMetrics | ICompanyMetrics>
    {
        const metricsMap = new Map<string, ILocationMetrics | ICompanyMetrics>();

        for (const review of reviews)
        {
            const id: string = review[idKey];
            const { sentiment, rating, time } = review;

            if (!metricsMap.has(id))
            {
                metricsMap.set(id, {
                    total_reviews: 0,
                    total_good: 0,
                    total_bad: 0,
                    rating_sum: 0,
                    chart_data: [],
                    total_trees: 0
                });
            }

            const metrics: ILocationMetrics | ICompanyMetrics = metricsMap.get(id)!;
            metrics.total_reviews += 1;
            metrics.total_good += sentiment === ReviewConstants.GOOD ? 1 : 0;
            metrics.total_bad += sentiment === ReviewConstants.BAD ? 1 : 0;
            metrics.rating_sum += rating;

            if (review.source === ReviewConstants.REVIRO)
            {
                metrics.total_trees += 1;
            }

            const dayTimestamp: number = this.getDayStartTimestamp(time);

            let dayData: IChartData = metrics.chart_data.find((data: IChartData): boolean => data.timestamp === dayTimestamp);

            if (!dayData)
            {
                dayData = { timestamp: dayTimestamp, good: 0, bad: 0 };
                metrics.chart_data.push(dayData);
            }

            sentiment === ReviewConstants.GOOD ? dayData.good++ : dayData.bad++;
        }

        return metricsMap;
    }

    /**
     * Aggregates customer metrics based on company metrics.
     *
     * @param companyMetricsMap - The company metrics map.
     * @param transaction - The database transaction.
     */
    private async aggregateCustomerMetrics(
        companyMetricsMap: Map<string, ILocationMetrics | ICompanyMetrics>,
        transaction: Transaction
    ): Promise<Map<string, ICompanyMetrics>>
    {
        const customerMetricsMap = new Map<string, ICompanyMetrics>();

        const companies: Company[] = await Company.findAll({
            attributes: [
                "company_id",
                "customer_id"
            ],
            where: { company_id: { [Op.in]: Array.from(companyMetricsMap.keys()) } },
            transaction
        });

        for (const company of companies)
        {
            const companyId: string = company.company_id;
            const customerId: string = company.customer_id;

            if (!customerMetricsMap.has(customerId))
            {
                customerMetricsMap.set(customerId, {
                    total_reviews: 0,
                    total_good: 0,
                    total_bad: 0,
                    rating_sum: 0,
                    chart_data: [],
                    total_trees: 0
                });
            }

            const customerMetrics: ICompanyMetrics = customerMetricsMap.get(customerId)!;
            const companyMetrics: ILocationMetrics | ICompanyMetrics = companyMetricsMap.get(companyId)!;

            customerMetrics.total_reviews += companyMetrics.total_reviews;
            customerMetrics.total_good += companyMetrics.total_good;
            customerMetrics.total_bad += companyMetrics.total_bad;
            customerMetrics.rating_sum += companyMetrics.rating_sum;
            customerMetrics.total_trees += companyMetrics.total_trees || 0;

            customerMetrics.chart_data = this.mergeChartData(
                customerMetrics.chart_data || [],
                companyMetrics.chart_data || []
            );
        }

        return customerMetricsMap;
    }

    /**
     * Merges existing chart data with new chart data, ensuring aggregation by day.
     *
     * @param existingChartData
     * @param newChartData
     * @private
     */
    private mergeChartData(existingChartData: IChartData[], newChartData: IChartData[]): IChartData[]
    {
        const chartDataMap: Map<number, IChartData> = new Map();

        for (const data of existingChartData)
        {
            chartDataMap.set(data.timestamp, { ...data });
        }

        for (const data of newChartData)
        {
            if (chartDataMap.has(data.timestamp))
            {
                const existingData: IChartData = chartDataMap.get(data.timestamp)!;
                existingData.good += data.good;
                existingData.bad += data.bad;
            }
            else
            {
                chartDataMap.set(data.timestamp, { ...data });
            }
        }

        return Array.from(chartDataMap.values()).sort((a: IChartData, b: IChartData): number => a.timestamp - b.timestamp);
    }

    /**
     * Returns the timestamp for the start of the day in milliseconds.
     */
    private getDayStartTimestamp(timestamp: number): number
    {
        const date = new Date(timestamp);
        date.setHours(0, 0, 0, 0);

        return date.getTime();
    }
}
