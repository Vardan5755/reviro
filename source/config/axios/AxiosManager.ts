import { ServiceManager } from "@config/ServiceManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import axios, { AxiosError, AxiosInstance } from "axios";
import axiosRetry from "axios-retry";
import dotenv from "dotenv";

dotenv.config();

/**
 * AxiosManager is a singleton class responsible for managing the Axios connection.
 * It provides methods to connect to and gracefully stop the Axios client.
 */
export class AxiosManager extends ServiceManager
{
    /**
     * Singleton instance of the AxiosManager class.
     *
     * @private
     */
    private static instance: AxiosManager;

    /**
     * The Axios client instance.
     *
     * @private
     */
    private _axiosClient: AxiosInstance;

    /**
     * Constructs a new AxiosManager instance.
     * Initializes the AxiosManager with the provided configuration.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use AxiosManager.getInstance() instead of new.");
        }
    }

    /**
     * Gets the single instance of the AxiosManager class.
     * @returns The single instance of the AxiosManager class.
     */
    public static getInstance(): AxiosManager
    {
        if (!AxiosManager.instance)
        {
            AxiosManager.instance = new AxiosManager(Enforce);
        }

        return AxiosManager.instance;
    }

    /**
     * Connects to the AxiosManager server using the configuration from the Config class.
     * Logs the connection status and handles reconnection on errors.
     * @throws Will throw an error if the connection fails.
     */
    public async connect(): Promise<void>
    {
        return new Promise((resolve: (value: (PromiseLike<void> | void)) => void, reject: (reason?: any) => void): void =>
        {
            this._axiosClient = axios.create({
                timeout: 60000,
                headers: { "Content-Type": "application/json" }
            });

            axiosRetry(this._axiosClient, {
                retries: 3, retryCondition: (error: AxiosError) =>
                {
                    return axiosRetry.isNetworkOrIdempotentRequestError(error);
                }
            });

            resolve();
        });
    }

    /**
     * Gracefully stops the AxiosInstance client by closing the connection.
     * Logs the disconnection status.
     */
    public async gracefulStop(): Promise<void>
    {
        return Promise.resolve();
    }

    /**
     * Gets the Axios client instance.
     * @returns The Axios client instance.
     * @throws Will throw an error if the Axios client is not initialized.
     */
    public get axiosClient(): AxiosInstance
    {
        if (!this._axiosClient)
        {
            throw new ServerError(ServerError.INTERNAL, "Axios Client instance not initialized.");
        }

        return this._axiosClient;
    }
}

/**
 * Enforces the Singleton pattern.
 * @constructor
 */
function Enforce(): void
{
}
