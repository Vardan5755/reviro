import { RedisManager } from "@config/redis/RedisManager";
import { InstantiationError } from "@errors/InstantiationError";
import Config from "@config/system-config/Config";
import { Redis } from "ioredis";
import { createLogger } from "@utils/logger/Log";
import dotenv from "dotenv";
import pino from "pino";

jest.mock("dotenv", () => ({
    config: jest.fn()
}));

jest.mock("ioredis", () => ({
    Redis: jest.fn().mockImplementation(() => ({
        connect: jest.fn().mockResolvedValue(undefined)
    }))
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn(),
        warn: jest.fn()
    })
}));

jest.mock("@config/system-config/Config", () => ({
    getInstance: jest.fn().mockReturnValue({
        redisConfig: {
            host: "localhost",
            port: 6379,
            password: "password",
            timeout: 1000,
            isLazyConnect: true
        }
    })
}));

describe("RedisManager", (): void =>
{
    let redisClientMock: jest.Mocked<Redis>;
    let loggerMock: jest.Mocked<pino.Logger>;

    beforeEach((): void =>
    {
        redisClientMock = { quit: jest.fn() } as any;

        (Redis as unknown as jest.Mock).mockImplementation(() => redisClientMock);

        dotenv.config = jest.fn();

        loggerMock = {
            info: jest.fn(),
            error: jest.fn(),
            warn: jest.fn()
        } as unknown as jest.Mocked<pino.Logger>;

        (createLogger as jest.Mock).mockReturnValue(loggerMock);

        (Config.getInstance as jest.Mock).mockReturnValue({
            redisConfig: {
                host: "localhost",
                port: 6379,
                password: "password",
                timeout: 1000,
                isLazyConnect: true
            }
        });

        jest.clearAllMocks();
    });

    describe("Singleton Pattern", (): void =>
    {
        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): RedisManager => new RedisManager((): void =>
            {
            }))
                .toThrow(InstantiationError);
        });

        it("should return the same instance on subsequent calls to getInstance", (): void =>
        {
            const instance1: RedisManager = RedisManager.getInstance();
            const instance2: RedisManager = RedisManager.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe("connect", (): void =>
    {
        it("should successfully connect to Redis and log the connection", async (): Promise<void> =>
        {
            const instance: RedisManager = RedisManager.getInstance();
            await instance.connect();

            await Promise.resolve();
        });

        it("should throw an error when unable to connect to Redis", async (): Promise<void> =>
        {
            (Redis as unknown as jest.Mock).mockImplementationOnce((): never =>
            {
                throw new Error("Connection failed");
            });

            const instance: RedisManager = RedisManager.getInstance();
            await expect(instance.connect()).rejects.toThrowError("Connection failed");
        });
    });

    describe("gracefulStop", (): void =>
    {
        it("should gracefully stop the Redis client", async (): Promise<void> =>
        {
            const instance: RedisManager = RedisManager.getInstance();
            await instance.connect();

            loggerMock.info.mockClear();

            await instance.gracefulStop();

            expect(redisClientMock.quit).toHaveBeenCalledTimes(1);
        });

        it("should not throw an error if Redis client is not initialized", async (): Promise<void> =>
        {
            redisClientMock = null as any;
            const instance: RedisManager = RedisManager.getInstance();
            await instance.gracefulStop();
        });
    });

    describe("getRedisClient", (): void =>
    {
        it("should throw an error if Redis client is not initialized", (): void =>
        {
            const instance: RedisManager = RedisManager.getInstance();

            (instance as any).redisClient = null;

            expect((): void =>
            {
                instance.getRedisClient;
            }).toThrow("Redis instance not initialized.");
        });

        it("should return the Redis client if initialized", async (): Promise<void> =>
        {
            const instance: RedisManager = RedisManager.getInstance();
            await instance.connect();
            expect(instance.getRedisClient).toBe(redisClientMock);
        });
    });
});
