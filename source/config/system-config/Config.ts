import path from "path";
import { IAppConfig } from "./io/IAppConfig";
import fs from "fs";
import { ValidationResult } from "joi";
import {
    validateAppConfig,
    validateAuthConfig,
    validatePostgresConfig,
    validateRedisConfig,
    validateReviewsConfig,
    validateStripeConfig
} from "./ConfigValidator";
import { IPostgresConfig } from "./io/IPostgresConfig";
import pino from "pino";
import { IRedisConfig } from "./io/IRedisConfig";

import { createLogger } from "../../utils/logger/Log";
import { IAuthConfig } from "./io/IAuthConfig";

import { IReviewsConfig } from "./io/IReviewsConfig";
import { IStripeConfig } from "./io/IStripeConfig";
import { InstantiationError } from "../../errors/InstantiationError";

const logger: pino.Logger = createLogger(module);

/**
 * Class responsible for reading the system configuration files.
 * This class follows the Singleton pattern to ensure only one instance is created.
 * It reads and validates configuration files for the application, Redis connection, PostgreSQL connection
 */
export default class Config
{
    private static instance: Config;
    private _appConfig: IAppConfig;
    private _postgresConfig: IPostgresConfig;
    private _redisConfig: IRedisConfig;
    private _authConfig: IAuthConfig;
    private _reviewsConfig: IReviewsConfig;
    private _stripeConfig: IStripeConfig;

    /**
     * Constructs a new instance of the Config class.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws If the enforce function is not provided or configuration files cannot be read.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use Config.getInstance() instead of new.");
        }

        try
        {
            this._appConfig = this.readConfigFile<IAppConfig>("app.json", validateAppConfig);
            this._postgresConfig = this.readConfigFile<IPostgresConfig>("postgres.json", validatePostgresConfig);
            this._redisConfig = this.readConfigFile<IRedisConfig>("redis-config.json", validateRedisConfig);
            this._authConfig = this.readConfigFile<IAuthConfig>("auth.json", validateAuthConfig);
            this._reviewsConfig = this.readConfigFile<IReviewsConfig>("google-apis.json", validateReviewsConfig);
            this._stripeConfig = this.readConfigFile<IStripeConfig>("stripe.json", validateStripeConfig);
        }
        catch (error)
        {
            logger.error("Error reading config file", error.message);
        }
    }

    /**
     * Gets the application configuration.
     * @returns The application configuration.
     */
    public get appConfig(): IAppConfig
    {
        return this._appConfig;
    }

    /**
     * Gets the PostgreSQL configuration.
     * @returns The PostgreSQL configuration.
     */
    public get postgresConfig(): IPostgresConfig
    {
        return this._postgresConfig;
    }

    /**
     * Gets the Redis configuration.
     * @returns The Redis configuration
     */
    public get redisConfig(): IRedisConfig
    {
        return this._redisConfig;
    }

    /**
     * Gets the authentication configuration.
     * @returns The authentication configuration.
     */
    public get authConfig(): IAuthConfig
    {
        return this._authConfig;
    }

    /**
     * Sets the authentication configuration.
     * @param value - The authentication configuration.
     */
    public set authConfig(value: IAuthConfig)
    {
        this._authConfig = value;
    }

    /**
     * Gets the places configuration.
     * @returns The reviews configuration.
     */
    public get reviewsConfig(): IReviewsConfig
    {
        return this._reviewsConfig;
    }

    /**
     * Gets the stripe configuration.
     * @returns The stripe configuration.
     */
    public get stripeConfig(): IStripeConfig
    {
        return this._stripeConfig;
    }

    /**
     * Gets the single instance of the Config class.
     * @returns The single instance of the Config class.
     */
    public static getInstance(): Config
    {
        if (!Config.instance)
        {
            Config.instance = new Config(Enforce);
        }

        return Config.instance;
    }

    /**
     * Reads and validates a configuration file.
     * @param fileName - The name of the configuration file.
     * @param validate - The validation function for the configuration data.
     * @returns The validated configuration data.
     * @throws If the configuration file is not found or validation fails.
     */
    private readConfigFile = <T>(fileName: string, validate: (data: {}) => ValidationResult<T>): T =>
    {
        const fileFullName: string = path.join(__dirname, "..", "..", "configs", fileName);

        if (!fs.existsSync(fileFullName))
        {
            throw new Error(`Config file '${fileName}' not found`);
        }

        const rawData: string = fs.readFileSync(fileFullName, "utf-8");
        const jsonData = JSON.parse(rawData);

        const validationResult: ValidationResult = validate(jsonData);

        if (validationResult.error)
        {
            logger.error(`Error validating config file '${fileName}'`, validationResult.error.message);
            throw validationResult.error;
        }

        return validationResult.value;
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
