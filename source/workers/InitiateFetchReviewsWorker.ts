import { AxiosManager } from "@config/axios/AxiosManager";
import { PostgresManager } from "@config/db/PostgresManager";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { RedisManager } from "@config/redis/RedisManager";
import {
    ReviewServiceImpl
} from "@modules/review-service/services/impl/ReviewServiceImpl";
import { ReviewService } from "@modules/review-service/services/ReviewService";
import { createLogger } from "@utils/logger/Log";
import cron from "node-cron";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

// Only used inside this child
let cronJobInitialized: boolean = false;
let reviewService: ReviewService | null = null;

(async (): Promise<void> =>
{
    try
    {
        logger.info("🔄 Child process initializing...");

        // 1. Connect to necessary services
        await PostgresManager.getInstance().connect();
        await RabbitManager.getInstance().connect();
        await RedisManager.getInstance().connect();
        await AxiosManager.getInstance().connect();

        logger.info("✅ Child process connected to services.");

        reviewService = ReviewServiceImpl.getInstance();

        await runFetchReviewsJob();

        process.on("message", async (message) =>
        {
            if (message === "initialize" && !cronJobInitialized)
            {
                logger.info("🕒 Received 'initialize' message. Starting cron job...");

                startCronJob();
                cronJobInitialized = true;

                process.send?.("cron_started");
            }
        });
    }
    catch (error)
    {
        logger.error(`❌ Error initializing child process: ${error.message}`);
        process.send?.(`Error: ${error.message}`);
    }
})();

/**
 * Run the review-fetch job immediately (once at startup).
 */
async function runFetchReviewsJob(): Promise<void>
{
    try
    {
        if (!reviewService)
        {
            reviewService = ReviewServiceImpl.getInstance();
        }

        logger.info("📥 Running immediate fetch job...");
        await reviewService.initiateFetchReviewsJob();
        logger.info("✅ Immediate fetch job completed.");
    }
    catch (error)
    {
        logger.error(`❌ Error running immediate fetch job: ${error.message}`);
    }
}

/**
 * Starts the cron job to fetch reviews every 15 minutes.
 */
function startCronJob(): void
{
    cron.schedule("*/15 * * * *", async () =>
    {
        logger.info("🔄 Running scheduled job: Fetching reviews...");

        try
        {
            await reviewService.initiateFetchReviewsJob();
            logger.info("✅ Successfully fetched reviews.");
        }
        catch (error)
        {
            logger.error(`❌ Error fetching reviews: ${error.message}`);
        }
    });

    logger.info("✅ Cron job initialized. Will run every 15 minutes.");
}
