import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { RedisManager } from "@config/redis/RedisManager";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";

jest.mock("@config/redis/RedisManager");
jest.mock("@utils/formatter/string/StringFormatter");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

describe("RedisCacheUtils", (): void =>
{
    let redisCacheUtils: RedisCacheUtils;
    let redisClientMock: any;
    let result: boolean;

    beforeEach((): void =>
    {
        redisCacheUtils = RedisCacheUtils.getInstance();
        redisClientMock = {
            set: jest.fn(),
            get: jest.fn(),
            del: jest.fn(),
            exists: jest.fn(),
            flushdb: jest.fn()
        };

        (RedisManager.getInstance as jest.Mock).mockReturnValue({
            getRedisClient: redisClientMock
        });

        (StringFormatter.toJson as jest.Mock).mockReturnValue({});
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("put", (): void =>
    {
        it("should successfully store a value in Redis", async (): Promise<void> =>
        {
            redisClientMock.set.mockResolvedValue("OK");

            result = await redisCacheUtils.put("testKey", { data: "test" }, 3600);

            expect(result).toBe(true);
            expect(redisClientMock.set).toHaveBeenCalledWith("testKey", "{\"data\":\"test\"}", "EX", 3600);
        });

        it("should handle errors when storing a value in Redis", async (): Promise<void> =>
        {
            redisClientMock.set.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.put("testKey", { data: "test" }, 3600);

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalledWith("Error setting key \"testKey\" in Redis:", expect.any(Error));
        });
    });

    describe("get", (): void =>
    {
        let result: unknown;

        it("should successfully retrieve a value from Redis", async (): Promise<void> =>
        {
            redisClientMock.get.mockResolvedValue("{\"data\":\"test\"}");

            result = await redisCacheUtils.get("testKey");

            expect(result).toEqual({});
            expect(redisClientMock.get).toHaveBeenCalledWith("testKey");
        });

        it("should return null if key does not exist in Redis", async (): Promise<void> =>
        {
            redisClientMock.get.mockResolvedValue(null);

            result = await redisCacheUtils.get("testKey");

            expect(result).toBeNull();
            expect(redisClientMock.get).toHaveBeenCalledWith("testKey");
        });

        it("should handle errors when retrieving a value from Redis", async (): Promise<void> =>
        {
            redisClientMock.get.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.get("testKey");

            expect(result).toBeNull();
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe("delete", (): void =>
    {
        it("should successfully delete a key from Redis", async (): Promise<void> =>
        {
            redisClientMock.del.mockResolvedValue(1);

            result = await redisCacheUtils.delete("testKey");

            expect(result).toBe(true);
            expect(redisClientMock.del).toHaveBeenCalledWith("testKey");
        });

        it("should handle errors when deleting a key from Redis", async (): Promise<void> =>
        {
            redisClientMock.del.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.delete("testKey");

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe("exists", (): void =>
    {
        it("should return true if the key exists in Redis", async (): Promise<void> =>
        {
            redisClientMock.exists.mockResolvedValue(1);

            result = await redisCacheUtils.exists("testKey");

            expect(result).toBe(true);
            expect(redisClientMock.exists).toHaveBeenCalledWith("testKey");
        });

        it("should return false if the key does not exist in Redis", async (): Promise<void> =>
        {
            redisClientMock.exists.mockResolvedValue(0);

            result = await redisCacheUtils.exists("testKey");

            expect(result).toBe(false);
            expect(redisClientMock.exists).toHaveBeenCalledWith("testKey");
        });

        it("should handle errors when checking existence of a key in Redis", async (): Promise<void> =>
        {
            redisClientMock.exists.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.exists("testKey");

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe("clear", (): void =>
    {
        it("should successfully clear all keys in Redis", async (): Promise<void> =>
        {
            redisClientMock.flushdb.mockResolvedValue("OK");

            result = await redisCacheUtils.clear();

            expect(result).toBe(true);
            expect(redisClientMock.flushdb).toHaveBeenCalled();
        });

        it("should handle errors when clearing Redis", async (): Promise<void> =>
        {
            redisClientMock.flushdb.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.clear();

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalled();
        });
    });
});
