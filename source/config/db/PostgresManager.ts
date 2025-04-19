import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import dotenv from "dotenv";
import path from "node:path";
import { Sequelize } from "sequelize-typescript";
import { ServiceManager } from "../ServiceManager";
import Config from "../system-config/Config";

dotenv.config();

/**
 * PostgresManager is a singleton class responsible for managing the PostgreSQL connection.
 * It provides methods to connect to and gracefully stop the PostgreSQL client.
 */
export class PostgresManager extends ServiceManager
{
    /**
     * Singleton instance of the PostgresManager class.
     * @private
     */
    private static instance: PostgresManager;

    /**
     * The Sequelize client instance.
     * @private
     */
    private _sequelize: Sequelize;

    /**
     * Constructs a new PostgresManager instance.
     * Initializes the PostgresManager with the provided configuration.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PostgresManager.getInstance() instead of new.");
        }
    }

    /**
     * Gets the single instance of the PostgresManager class.
     * @returns The single instance of the PostgresManager class.
     */
    public static getInstance(): PostgresManager
    {
        if (!PostgresManager.instance)
        {
            PostgresManager.instance = new PostgresManager(Enforce);
        }

        return PostgresManager.instance;
    }

    /**
     * Connects to the PostgreSQL server using the configuration from the Config class.
     * Logs the connection status and handles reconnection on errors.
     * @throws Will throw an error if the connection fails.
     */
    public async connect(): Promise<void>
    {
        const {
            host,
            port,
            database,
            username,
            password,
            dialect,
            logging,
            pool: { max, min, acquire, idle },
            retry: { max_retry, match_options }
        } = Config.getInstance().postgresConfig;

        const sslEnabled = process.env.POSTGRES_DB_SSL_MODE_ENABLED === "true";

        this._sequelize ??= new Sequelize({
            ssl: process.env.POSTGRES_DB_SSL_MODE_ENABLED === "true",
            host: process.env.POSTGRES_DB_HOST || host,
            port: parseInt(process.env.POSTGRES_DB_PORT) || port,
            database: process.env.POSTGRES_DB || database,
            username: process.env.POSTGRES_USER || username,
            password: process.env.POSTGRES_PASSWORD || password,
            dialect: dialect,
            logging: logging,
            pool: { max, min, acquire, idle },
            retry: { max: max_retry, match: match_options },
            dialectOptions: sslEnabled
                ? {
                    ssl: {
                        require: true,
                        rejectUnauthorized: false
                    }
                } : {}
        });

        try
        {
            this._sequelize.addModels([path.resolve(__dirname, "./models")]);
            await this._sequelize.authenticate();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Unable to connect to the database with error: ${error.message}`);
        }
    }

    /**
     * Gracefully stops the PostgreSQL client by closing the connection.
     * Logs the disconnection status.
     */
    public async gracefulStop(): Promise<void>
    {
        if (this._sequelize)
        {
            await this._sequelize.close();
        }
    }

    /**
     * Gets the Sequelize client instance.
     * @returns The Sequelize client instance.
     * @throws Will throw an error if the Sequelize client is not initialized.
     */
    public get sequelize(): Sequelize
    {
        if (!this._sequelize)
        {
            throw new ServerError(ServerError.INTERNAL, "Sequelize instance not initialized.");
        }

        return this._sequelize;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
