import { Sequelize } from "sequelize-typescript";
import dotenv from "dotenv";
import { ServiceManager } from "../ServiceManager";
import { createLogger } from "../../utils/logger/Log";
import pino from "pino";
import path from "node:path";
import Config from "../system-config/Config";
import { ServerError } from "../../errors/ServerError";
import Customer from "./models/Customer";
import { Company } from "./models/Company";
import { Location } from "./models/Location";
import { BillingInfo } from "./models/BillingInfo";

const logger: pino.Logger = createLogger(module);

dotenv.config();

/**
 * PostgresManager is a singleton class responsible for managing the PostgreSQL connection.
 * It provides methods to connect to and gracefully stop the PostgreSQL client.
 */
export class PostgresManager extends ServiceManager
{
    private static instance: PostgresManager;
    private sequelize: Sequelize;

    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use PostgresManager.getInstance() instead of new.");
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
    protected async connect(): Promise<void>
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

        this.sequelize ??= new Sequelize({
            host: process.env.DB_HOST || host,
            port: parseInt(process.env.DB_PORT) || port,
            database: process.env.POSTGRES_DB || database,
            username: process.env.POSTGRES_USER || username,
            password: process.env.POSTGRES_PASSWORD || password,
            dialect: dialect,
            logging: logging,
            pool: { max, min, acquire, idle },
            retry: { max: max_retry, match: match_options }
        });

        this.sequelize.addModels([path.resolve(__dirname, "./models")]);

        Customer.hasMany(Company, { foreignKey: "customer_id", sourceKey: "customer_id" });
        Company.belongsTo(Customer, { foreignKey: "customer_id", targetKey: "customer_id" });

        Company.hasMany(Location, { foreignKey: "company_id", sourceKey: "company_id" });
        Location.belongsTo(Company, { foreignKey: "company_id", targetKey: "company_id" });

        Company.hasMany(BillingInfo, { foreignKey: "company_id" });
        BillingInfo.belongsTo(Company, { foreignKey: "company_id" });

        try
        {
            await this.sequelize.authenticate();
            logger.info("PostgreSQL connection has been established successfully.");
        }
        catch (error)
        {
            logger.error("Unable to connect to the database:", error.message);
            throw new ServerError(ServerError.INTERNAL, `Unable to connect to the database with error: ${error.message}`);
        }
    }

    /**
     * Gracefully stops the PostgreSQL client by closing the connection.
     * Logs the disconnection status.
     */
    public async gracefulStop(): Promise<void>
    {
        if (this.sequelize)
        {
            await this.sequelize.close();
            logger.info("PostgreSQL connection has been closed.");
        }
    }

    /**
     * Gets the Sequelize client instance.
     * @returns The Sequelize client instance.
     * @throws Will throw an error if the Sequelize client is not initialized.
     */
    public get sequelizeConfig(): Sequelize
    {
        if (!this.sequelize)
        {
            throw new ServerError(ServerError.INTERNAL, "Sequelize instance not initialized.");
        }

        return this.sequelize;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
