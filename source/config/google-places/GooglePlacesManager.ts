import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { Client } from "@googlemaps/google-maps-services-js";
import { createLogger } from "@utils/logger/Log";
import dotenv from "dotenv";
import pino from "pino";
import { ServiceManager } from "../ServiceManager";

dotenv.config();

const logger: pino.Logger = createLogger(module);

/**
 * Class representing the Google Places manager.
 * This class manages the connection to the Google Places API.
 */
export class GooglePlacesManager extends ServiceManager
{
    /**
     * The singleton instance of `GooglePlacesManager`.
     */
    private static instance: GooglePlacesManager;

    /**
     * The Google Places client instance.
     */
    private client: Client;

    /**
     * Creates an instance of `GooglePlacesManager`.
     * Initializes the Google Places client.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use GooglePlacesManager.getInstance() instead of new.");
        }
    }

    /**
     * Returns the singleton instance of GooglePlacesManager.
     *
     * @returns The singleton instance of GooglePlacesManager.
     */
    public static getInstance(): GooglePlacesManager
    {
        if (!GooglePlacesManager.instance)
        {
            GooglePlacesManager.instance = new GooglePlacesManager(Enforce);
        }

        return GooglePlacesManager.instance;
    }

    /**
     * Connects to the Google Places API.
     * Initializes the Google Places client.
     */
    public async connect(): Promise<void>
    {
        this.client = new Client({});
        logger.info("GooglePlacesManager connected successfully.");
    }

    /**
     * Gets the Google Places client instance.
     * @returns The Google Places client instance.
     * @throws Will throw an error if the Google Places client is not initialized.
     */
    public get placesClient(): Client
    {
        if (!this.client)
        {
            throw new ServerError(ServerError.INTERNAL, "Google instance not initialized.");
        }

        return this.client;
    }

    /**
     * Gracefully stops the Google Places API connection.
     */
    public gracefulStop(): Promise<void>
    {
        return Promise.resolve();
    }
}

function Enforce(): void
{
}
