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

        logger.info(`handle: Received ${validation.value.length} reviews`);
        logger.debug(`Sample review: ${JSON.stringify(validation.value[0], null, 2)}`);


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

            logger.info(`Location metrics to upsert: ${locationMetricsMap.size}`);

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
    ): Promise<void>
    {
        const ids: string[] = Array.from(metricsMap.keys());

        for (let i = 0; i < ids.length; i += batchSize)
        {
            const batchIds: string[] = ids.slice(i, i + batchSize);
            const batchMetricsMap = new Map(batchIds.map((id: string): [string, ILocationMetrics | ICompanyMetrics] => [
                id,
                metricsMap.get(id)!
            ]));
            await this.processBatch(model, batchMetricsMap, idKey, transaction);
        }
    }

    /**
     * Processes a batch of metrics.
     *
     * @param model - The model to use.
     * @param metricsMap - The metrics map.
     * @param idKey - The key to use for the id.
     * @param transaction - The transaction.
     * @private
     */
    private async processBatch(
        model: ModelStatic<LocationMetrics | CompanyMetrics | CustomerMetrics>,
        metricsMap: Map<string, ILocationMetrics | ICompanyMetrics>,
        idKey: "location_id" | "company_id" | "customer_id",
        transaction: Transaction
    ): Promise<void>
    {
        logger.info(`processBatch: Processing ${metricsMap.size} records for model: ${model.name}, idKey: ${idKey}`);

        const ids: string[] = Array.from(metricsMap.keys());

        logger.info(`[${idKey}] IDs to upsert: ${JSON.stringify(ids)}`);

        const existingMetrics: (LocationMetrics | CompanyMetrics | CustomerMetrics)[] = await model.findAll({
            where: { [idKey]: { [Op.in]: ids } },
            transaction
        });

        const existingMetricsMap: Map<string, any> = new Map<string, ILocationMetrics | ICompanyMetrics | ICustomerMetrics>();

        for (const metric of existingMetrics)
        {
            // TODO: Fix the toJson generic type
            existingMetricsMap.set(metric[idKey], metric.toJSON());
        }

        const upsertData: {}[] = [];

        for (const [
            id,
            newMetrics
        ] of metricsMap.entries())
        {
            if (!newMetrics) {
                logger.error(`[${idKey}] No metrics found for ID: ${id}. Skipping.`);
                continue;
            }
            const existing: ILocationMetrics | ICompanyMetrics | ICustomerMetrics = existingMetricsMap.get(id);

            let total_reviews: number = Number(newMetrics.total_reviews) || 0;
            let total_good: number = Number(newMetrics.total_good) || 0;
            let total_bad: number = Number(newMetrics.total_bad) || 0;
            let rating_sum: number = Number(newMetrics.rating_sum) || 0;
            let chart_data: IChartData[] = newMetrics.chart_data || [];
            let total_trees: number = Number(newMetrics.total_trees) || 0;

            console.log(`${idKey} 0 `, total_reviews);
            console.log(existing.total_reviews);

            if (existing)
            {
                total_reviews += Number(existing.total_reviews) || 0;
                total_good += Number(existing.total_good) || 0;
                total_bad += Number(existing.total_bad) || 0;
                rating_sum += (Number(existing.rating) || 0) * (Number(existing.total_reviews) || 0);
                total_trees += Number(existing.total_trees) || 0;
                chart_data = this.mergeChartData(existing.chart_data || [], newMetrics.chart_data || []);
            }

            console.log(`${idKey} 1 `, total_reviews);

            const rating: number = total_reviews > 0
                ? NumberFormatter.toDecimal(rating_sum / total_reviews)
                : 0;

            upsertData.push({
                [idKey]: id,
                total_reviews,
                total_good,
                total_bad,
                rating,
                chart_data,
                total_trees
            });
        }

        logger.info(`[${idKey}] Upserting ${upsertData.length} rows into ${model.name}`);
        logger.debug(`[${idKey}] Upsert data sample: ${JSON.stringify(upsertData.slice(0, 3), null, 2)}`);

        await model.bulkCreate(upsertData,
            {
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

        logger.info(`[${idKey}] Bulk create succeeded for ${model.name}`);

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
