import { RedisManager } from "@config/redis/RedisManager";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { ChainableCommander, Redis } from "ioredis";
import { FindOptions } from "sequelize";
import { gunzip, gzip } from "zlib";
import { promisify } from "util";

const compress = promisify(gzip);
const decompress = promisify(gunzip);

const logger: pino.Logger = createLogger(module);

export class RedisCacheUtils
{
    /**
     * The batch size for deleting keys in Redis.
     * @private
     */
    private static readonly BATCH_SIZE: number = 500;

    /**
     * The singleton instance of the RedisCacheUtils class.
     * @private
     */
    private static instance: RedisCacheUtils;

    /**
     * Constructor for the RedisCacheUtils class.
     * Initializes the Redis client.
     * @private
     */
    private constructor()
    {
    }

    /**
     * Singleton instance getter
     * @returns {RedisCacheUtils} The single instance of RedisCacheUtils.
     */
    public static getInstance(): RedisCacheUtils
    {
        if (!RedisCacheUtils.instance)
        {
            RedisCacheUtils.instance = new RedisCacheUtils();
        }

        return RedisCacheUtils.instance;
    }

    /**
     * Stores a key-value pair in Redis with an optional expiration time.
     *
     * @param key The key under which the value is stored.
     * @param value The value to store. It will be stringified if it's an object.
     * @param ttl Optional time-to-live (in seconds) for the key.
     * @returns A promise resolving to true if the operation is successful.
     */
    public async put(key: string, value: unknown, ttl: number = 3600): Promise<boolean>
    {
        try
        {
            const serializedValue: string = typeof value === "string" ? value : await this.compress(value);

            await RedisManager.getInstance().getRedisClient.set(key, serializedValue, "EX", ttl);

            return true;
        }
        catch (error)
        {
            logger.error(`Error setting key "${key}" in Redis:`, error);

            return false;
        }
    }

    /**
     * Retrieves a value by its key from Redis.
     *
     * @param key The key to retrieve.
     * @returns A promise resolving to the value or null if not found.
     */
    public async get<T>(key: string): Promise<T | null>
    {
        try
        {
            const value: string = await RedisManager.getInstance().getRedisClient.get(key);

            return value ? (await this.decompress(value) as T) : null;
        }
        catch (error)
        {
            logger.error(`Error retrieving key "${key}" from Redis: ${error.message}`);

            return null;
        }
    }

    /**
     * Deletes a key from Redis.
     *
     * @param key The key to delete.
     * @returns A promise resolving to true if the key was deleted.
     */
    public async delete(key: string): Promise<boolean>
    {
        try
        {
            const result: number = await RedisManager.getInstance().getRedisClient.del(key);

            return result > 0;
        }
        catch (error)
        {
            logger.error(`Error deleting key "${key}" from Redis: ${error.message}`);

            return false;
        }
    }

    /**
     * Checks if a key exists in Redis.
     *
     * @param key The key to check.
     * @returns A promise resolving to true if the key exists, false otherwise.
     */
    public async exists(key: string): Promise<boolean>
    {
        try
        {
            const result: number = await RedisManager.getInstance().getRedisClient.exists(key);

            return result > 0;
        }
        catch (error)
        {
            logger.error(`Error checking existence of key "${key}" in Redis: ${error.message}`);

            return false;
        }
    }

    /**
     * Clears all keys in Redis (use with caution in production).
     * @returns A promise resolving to true if the operation is successful.
     */
    public async clear(): Promise<boolean>
    {
        try
        {
            await RedisManager.getInstance().getRedisClient.flushdb();

            return true;
        }
        catch (error)
        {
            logger.error(`Error clearing Redis database: ${error.message}`);

            return false;
        }
    }

    /**
     * Deletes all keys in Redis that start with the specified prefix.
     *
     * @param prefix The prefix to match keys against.
     * @returns A promise resolving to true if operation is successful.
     */
    public async invalidateCacheByPrefix(prefix: string): Promise<boolean>
    {
        try
        {
            const redisClient: Redis = RedisManager.getInstance().getRedisClient;
            const pattern: string = `${prefix}*`;
            const keys: string[] = await redisClient.keys(pattern);

            if (keys.length === 0)
            {
                return true;
            }

            for (let i = 0; i < keys.length; i += RedisCacheUtils.BATCH_SIZE)
            {
                const batch: string[] = keys.slice(i, i + RedisCacheUtils.BATCH_SIZE);
                const pipeline: ChainableCommander = redisClient.multi();

                for (const key of batch)
                {
                    pipeline.del(key);
                }

                await pipeline.exec();
            }

            return true;
        }
        catch (error)
        {
            logger.error(`Error deleting keys with prefix "${prefix}" from Redis: ${error.message}`);

            return false;
        }
    }

    /**
     * Compresses a JSON object to a base64 string.
     *
     * @param data The JSON object to compress.
     * @returns A promise resolving to the compressed base64 string.
     */
    private async compress(data: any): Promise<string>
    {
        return StringFormatter.toBase64(await compress(StringFormatter.stringify(data)));
    }

    /**
     * Decompresses a base64 string to a JSON object.
     *
     * @param data The base64 string to decompress.
     * @returns A promise resolving to the decompressed JSON object.
     */
    private async decompress(data: string): Promise<any>
    {
        const json: string = StringFormatter.toUtf8(await decompress(Buffer.from(data, "base64")));

        return StringFormatter.toJson(json);
    }

    /**
     * Serializes the options for caching.
     *
     * @param options The options to serialize.
     * @returns A string representing the serialized options.
     */
    public serializeCacheKeyOptions(options: FindOptions): string
    {
        const normalizedOptions = this.normalizeSequelizeValue(options);

        return JSON.stringify(normalizedOptions);
    }

    /**
     * Recursively normalizes Sequelize values to be JSON-serializable.
     * Replaces Symbol operators like Op.gt with "$gt", etc.
     *
     * @param value The value to normalize.
     * @private
     */
    private normalizeSequelizeValue(value: any): any
    {
        if (Array.isArray(value))
        {
            return value.map((val) =>this.normalizeSequelizeValue(val));
        }

        if (value && typeof value === "object")
        {
            const normalized: Record<string, any> = {};

            for (const key of Object.keys(value).sort())
            {
                normalized[key] = this.normalizeSequelizeValue(value[key]);
            }

            const symbolKeys: symbol[] = Object.getOwnPropertySymbols(value);

            for (const sym of symbolKeys)
            {
                const opKey = `$${sym.description ?? sym.toString()}`;
                normalized[opKey] = this.normalizeSequelizeValue(value[sym]);
            }

            return normalized;
        }

        return value;
    }
}
