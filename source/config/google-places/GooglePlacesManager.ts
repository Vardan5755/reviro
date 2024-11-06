import { ServiceManager } from "../ServiceManager";
import dotenv from "dotenv";
import pino from "pino";
import { Client } from "@googlemaps/google-maps-services-js";
import { createLogger } from "../../utils/logger/Log";
import { ServerError } from "../../errors/ServerError";
import { InstantiationError } from "../../errors/InstantiationError";

dotenv.config();

const logger: pino.Logger = createLogger(module);

export class GooglePlacesManager extends ServiceManager
{
    private static instance: GooglePlacesManager;
    private client: Client;

    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use GooglePlacesManager.getInstance() instead of new.");
        }
    }

    public static getInstance(): GooglePlacesManager
    {
        if (!GooglePlacesManager.instance)
        {
            GooglePlacesManager.instance = new GooglePlacesManager(Enforce);
        }

        return GooglePlacesManager.instance;
    }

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
    public get googleReviewConfig(): Client
    {
        if (!this.client)
        {
            throw new ServerError(ServerError.INTERNAL, "Google instance not initialized.");
        }

        return this.client;
    }

    public gracefulStop(): Promise<void>
    {
        return Promise.resolve();
    }
}

function Enforce(): void
{
}
