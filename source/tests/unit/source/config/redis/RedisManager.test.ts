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
            await expect(instance.connect()).rejects.toThrow("Connection failed");
        });

        it("should initialize Redis client with correct configuration", async (): Promise<void> => {
            process.env.REDIS_HOST = "env-host";
            process.env.REDIS_PORT = "6380";
            process.env.REDIS_PASSWORD = "env-password";

            const instance: RedisManager = RedisManager.getInstance();
            await instance.connect();

            expect(Redis).toHaveBeenCalledWith({
                lazyConnect: true,
                connectTimeout: 1000,
                host: "env-host",
                port: 6380,
                password: "env-password",
                family: 6,
                retryStrategy: expect.any(Function),
                reconnectOnError: expect.any(Function)
            });

            delete process.env.REDIS_HOST;
            delete process.env.REDIS_PORT;
            delete process.env.REDIS_PASSWORD;
        });

        it("should fallback to default config if env variables are not set", async (): Promise<void> => {
            const instance: RedisManager = RedisManager.getInstance();
            await instance.connect();

            expect(Redis).toHaveBeenCalledWith({
                lazyConnect: true,
                connectTimeout: 1000,
                host: "localhost",
                port: 6379,
                password: process.env.REDIS_PASSWORD || "password",
                family: 6,
                retryStrategy: expect.any(Function),
                reconnectOnError: expect.any(Function)
            });

        });

        it("should use retryStrategy function", async (): Promise<void> => {
            const instance: RedisManager = RedisManager.getInstance();
            await instance.connect();

            const retryStrategy = (Redis as unknown as jest.Mock).mock.calls[0][0].retryStrategy;

            expect(retryStrategy(1)).toBe(30);
            expect(retryStrategy(10)).toBe(300);
            expect(retryStrategy(100)).toBe(1000);
        });

        it("should use reconnectOnError function and return true for target errors", async (): Promise<void> => {
            const instance: RedisManager = RedisManager.getInstance();
            await instance.connect();

            const reconnectOnError = (Redis as unknown as jest.Mock).mock.calls[0][0].reconnectOnError;

            const readonlyError = new Error("READONLY You can't write against a read only slave.");
            const timeoutError = new Error("ETIMEDOUT");

            expect(reconnectOnError(readonlyError)).toBe(true);
            expect(reconnectOnError(timeoutError)).toBe(true);
        });

        it("should use reconnectOnError function and return false for non-target errors", async (): Promise<void> => {
            const instance: RedisManager = RedisManager.getInstance();
            await instance.connect();

            const reconnectOnError = (Redis as unknown as jest.Mock).mock.calls[0][0].reconnectOnError;

            const someOtherError = new Error("Some other error");
            expect(reconnectOnError(someOtherError)).toBe(false);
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
