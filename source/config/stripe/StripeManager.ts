import { StripeAccounts } from "@config/stripe/io/StripeAccounts";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import dotenv from "dotenv";
import Stripe from "stripe";
import { ServiceManager } from "../ServiceManager";
import Config from "../system-config/Config";
import { IStripeConfig } from "../system-config/io/IStripeConfig";

dotenv.config();

/**
 * StripeManager is a singleton class responsible for managing the Stripe connection.
 * It provides methods to initialize the Stripe client.
 */
export class StripeManager extends ServiceManager
{
    /**
     * The single instance of the StripeManager class.
     * @private
     */
    private static instance: StripeManager;

    /**
     * A map to store Stripe client instances, keyed by account identifier.
     * @private
     */
    private stripeClients: Map<string, Stripe>;

    /**
     * Constructs a new StripeManager instance.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use StripeManager.getInstance() instead of new.");
        }

        this.stripeClients = new Map<string, Stripe>();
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

        const secretKeyReviro: string = process.env.STRIPE_SECRET_KEY_REVIRO || stripeConfig.secretKeyReviro;
        const secretKeySocialWave: string = process.env.STRIPE_SECRET_KEY_SOCIAL_WAVE || stripeConfig.secretKeySocialWave;

        this.registerAccount(StripeAccounts.REVIRO, secretKeyReviro);
        this.registerAccount(StripeAccounts.SOCIAL_WAVE, secretKeySocialWave);
    }

    /**
     * Registers a new Stripe client for a specific account.
     * @param sourceOfClient - The identifier for the Stripe account.
     * @param secretKey - The secret key for the Stripe account.
     */
    public registerAccount(sourceOfClient: string, secretKey: string): void
    {
        if (this.stripeClients.has(sourceOfClient))
        {
            throw new ServerError(ServerError.CONFLICT, `Stripe client for account '${sourceOfClient}' is already registered.`);
        }

        this.stripeClients.set(sourceOfClient, new Stripe(secretKey, { apiVersion: "2024-10-28.acacia" }));
    }

    /**
     * Gets the Stripe client instance for a specific account.
     * @param sourceOfClient - The identifier for the Stripe account.
     * @returns The Stripe client instance.
     * @throws Will throw an error if the Stripe client for the account is not initialized.
     */
    public stripeClient(sourceOfClient: string): Stripe
    {
        const client = this.stripeClients.get(sourceOfClient);

        if (!client)
        {
            throw new ServerError(
                ServerError.NOT_FOUND,
                `Stripe client for account '${sourceOfClient}' is not registered.`
            );
        }

        return client;
    }

    /**
     * Gracefully stops the Stripe client (no explicit shutdown needed for Stripe).
     * This method can be expanded in the future if necessary.
     */
    public async gracefulStop(): Promise<void>
    {
        return Promise.resolve();
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
