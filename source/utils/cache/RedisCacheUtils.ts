import { RedisManager } from "@config/redis/RedisManager";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { ChainableCommander, Redis } from "ioredis";
import { FindOptions } from "sequelize";
import { gunzip, gzip } from "zlib";
import { promisify } from "util";
import { HashUtils } from "@utils/hash/HashUtils";
import pLimit, { LimitFunction } from "p-limit";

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
     * @param prefixes The prefixes to match keys against.
     * @returns A promise resolving to true if operation is successful.
     */
    public async invalidateCacheByPrefixes(...prefixes: string[]): Promise<boolean>
    {
        try
        {
            const redisClient: Redis = RedisManager.getInstance().getRedisClient;
            const allKeys = new Set<string>();

            await Promise.all(
                prefixes.map(async (prefix: string): Promise<void> =>
                {
                    const pattern = `${prefix}*`;
                    const keys: string[] = await redisClient.keys(pattern);
                    keys.forEach((key: string): Set<string> => allKeys.add(key));
                })
            );

            if (allKeys.size === 0)
            {
                return true;
            }

            const keysArray: string[] = Array.from(allKeys);
            const BATCH_SIZE: number = RedisCacheUtils.BATCH_SIZE || 500;
            const CONCURRENCY_LIMIT = 5;

            const limit: LimitFunction = pLimit(CONCURRENCY_LIMIT);
            const deleteTasks: Promise<any>[] = [];

            for (let i = 0; i < keysArray.length; i += BATCH_SIZE)
            {
                const batch: string[] = keysArray.slice(i, i + BATCH_SIZE);

                deleteTasks.push(
                    limit(async (): Promise<void> =>
                    {
                        const pipeline: ChainableCommander = redisClient.multi();
                        batch.forEach((key: string): ChainableCommander => pipeline.del(key));
                        await pipeline.exec();
                    })
                );
            }

            await Promise.all(deleteTasks);

            return true;
        }
        catch (error)
        {
            logger.error(`Error deleting keys with prefixes [${prefixes.join(", ")}] from Redis: ${error.message}`);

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
        const serializeInclude: (include: any) => any = (include: any): any =>
        {
            if (typeof include === "function")
            {
                return { model: include.name };
            }

            if (Array.isArray(include))
            {
                return include.map(serializeInclude);
            }

            if (include && typeof include === "object")
            {
                return {
                    model: typeof include.model === "function" ? include.model.name : include.model?.name || "unknown",
                    as: include.as,
                    where: this.normalizeSequelizeValue(include.where),
                    attributes: include.attributes,
                    required: include.required,
                    include: serializeInclude(include.include)
                };
            }

            return include;
        };

        const keyParts = {
            attributes: options.attributes,
            where: this.normalizeSequelizeValue(options.where),
            include: serializeInclude(options.include)
        };

        return JSON.stringify(keyParts);
    }

    /**
     * Recursively normalizes Sequelize values into JSON-serializable objects.
     * - Handles arrays, objects, and Sequelize operator Symbols (e.g., Symbol(Op.gt) becomes "$gt").
     * - Avoids circular references by tracking seen objects and replacing cycles with "[Circular]".
     * - Skips the "Transaction" key commonly found in Sequelize instances.
     *
     * @param value - The input value to normalize (object, array, primitive, etc.).
     * @param depth - Maximum recursion depth to avoid stack overflows (default is 30).
     * @param seen - A WeakSet used internally to track visited objects and detect cycles.
     * @returns A JSON-safe version of the input value.
     * @private
     */
    private normalizeSequelizeValue(
        value: any,
        depth: number = 30,
        seen: WeakSet<object> = new WeakSet()
    ): any
    {
        if (depth <= 0)
        {
            return value;
        }

        if (Array.isArray(value))
        {
            return value.map((val) => this.normalizeSequelizeValue(val, depth - 1, seen));
        }

        if (value && typeof value === "object")
        {
            if (seen.has(value))
            {
                return "[Circular]";
            }

            seen.add(value);

            const normalized: Record<string, any> = {};

            for (const key of Object.keys(value).sort())
            {
                if (key === "Transaction")
                {
                    continue;
                }

                normalized[key] = this.normalizeSequelizeValue(value[key], depth - 1, seen);
            }

            const symbolKeys: symbol[] = Object.getOwnPropertySymbols(value);

            for (const sym of symbolKeys)
            {
                const opKey = `$${sym.description ?? sym.toString()}`;
                normalized[opKey] = this.normalizeSequelizeValue(value[sym], depth - 1, seen);
            }

            return normalized;
        }

        return value;
    }

    /**
     * Generates a hashed cache key with a specified prefix.
     * - Uses a consistent hash function to obfuscate the original key.
     * - Ensures uniqueness and prevents collisions by combining prefix and hash.
     * - Useful for caching systems (e.g., Redis) where consistent key structure is required.
     *
     * @param key - The original string key to hash.
     * @param prefix - A namespace or category prefix to prepend to the hashed key.
     * @returns A string in the format "<prefix>:<hashedKey>" suitable for use as a cache key.
     * @public
     */

    public hashCacheKey(
        key: string,
        prefix: string
    ): string
    {
        return `${prefix}:${HashUtils.generateHash(key)}`;
    };
}
