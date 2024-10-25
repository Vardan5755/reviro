import Stripe from "stripe";
import dotenv from "dotenv";
import { ServiceManager } from "../ServiceManager";
import { createLogger } from "../../utils/logger/Log";
import pino from "pino";
import { ServerError } from "../../errors/ServerError";
import Config from "../system-config/Config";
import { IStripeConfig } from "../system-config/io/IStripeConfig";

const logger: pino.Logger = createLogger(module);
//
dotenv.config();

/**
 * StripeManager is a singleton class responsible for managing the Stripe connection.
 * It provides methods to initialize the Stripe client.
 */
export class StripeManager extends ServiceManager
{
    private static instance: StripeManager;
    private stripeClient: Stripe;

    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use StripeManager.getInstance() instead of new.");
        }
    }

    /**
     * Gets the single instance of the StripeManager class.
     * @returns The single instance of the StripeManager class.
     */
    public static getInstance(): StripeManager
    {
        if (!StripeManager.instance)
        {
            StripeManager.instance = new StripeManager(Enforce);
        }

        return StripeManager.instance;
    }

    /**
     * Connects to the Stripe API (no explicit connection needed for Stripe).
     * This method can be expanded in the future if necessary.
     */
    public async connect(): Promise<void>
    {
        const stripeConfig: IStripeConfig = Config.getInstance().stripeConfig;
        this.stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY || stripeConfig.secretKey);
        logger.info("Stripe connection initialized.");
    }

    /**
     * Gracefully stops the Stripe client (no explicit shutdown needed for Stripe).
     * This method can be expanded in the future if necessary.
     */
    public async gracefulStop(): Promise<void>
    {
        logger.info("Stripe client shutdown gracefully.");

        return Promise.resolve();
    }

    /**
     * Gets the Stripe client instance.
     * @returns The Stripe client instance.
     * @throws Will throw an error if the Stripe client is not initialized.
     */
    public get getStripeClient(): Stripe
    {
        if (!this.stripeClient)
        {
            throw new ServerError(ServerError.INTERNAL, "Stripe instance not initialized.");
        }

        return this.stripeClient;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
