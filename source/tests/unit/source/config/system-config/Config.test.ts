import fs from "fs";
import Config from "@config/system-config/Config";
import {InstantiationError} from "@errors/InstantiationError";
import {createLogger} from "@utils/logger/Log";
import pino from "pino";

jest.mock("fs");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

jest.mock("@config/system-config/ConfigValidator", () => {
    const mockValidation = (data: any) => ({value: data, error: null});

    return {
        validateAppConfig: jest.fn(mockValidation),
        validateAuthConfig: jest.fn(mockValidation),
        validatePostgresConfig: jest.fn(mockValidation),
        validateRabbitConnectionConfig: jest.fn(mockValidation),
        validateRabbitQueueConfig: jest.fn(mockValidation),
        validateRabbitSystemExchangeConfig: jest.fn(mockValidation),
        validateRedisConfig: jest.fn(mockValidation),
        validateReviewsConfig: jest.fn(mockValidation),
        validateStripeConfig: jest.fn(mockValidation)
    };
});

describe("Config", (): void => {
    beforeEach((): void => {
        jest.clearAllMocks();
        jest.spyOn(fs, "existsSync").mockReturnValue(true);
        jest.spyOn(fs, "readFileSync").mockImplementation((): string => JSON.stringify({key: "value"}));
    });

    afterEach((): void => {
        (Config as any).instance = null;
    });

    it("should read and validate configuration files successfully", (): void => {
        const instance: Config = Config.getInstance();
        expect(instance.appConfig).toEqual({key: "value"});
    });

    it("should log error when configuration validation fails", (): void => {
        require("@config/system-config/ConfigValidator").validateAppConfig.mockReturnValue({error: new Error("Invalid config")});
        Config.getInstance();
        expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("Error validating config file"));
    });

    it("should return redisConfig correctly", (): void => {
        const mockRedisConfig = {host: "localhost", port: 6379};
        (Config.getInstance() as any)._redisConfig = mockRedisConfig;

        expect(Config.getInstance().redisConfig).toEqual(mockRedisConfig);
    });

    it("should set authConfig correctly", (): void => {
        const mockAuthConfig = {key: "secret", expiresIn: 3600};

        (Config.getInstance() as any)._authConfig = mockAuthConfig;

        expect((Config.getInstance() as any)._authConfig).toEqual(mockAuthConfig);
    });

    it("should set postgresConfig correctly", (): void => {
        const mockPostgresConfig = {port: 8000, username: "postgres"};

        (Config.getInstance() as any)._postgresConfig = mockPostgresConfig;

        expect((Config.getInstance() as any).postgresConfig).toEqual(mockPostgresConfig);
    });

    it("should return socketConfig correctly", (): void => {
        const mockSocketConfig = {url: "ws://localhost", timeout: 5000};
        (Config.getInstance() as any)._socketConfig = mockSocketConfig;

        expect(Config.getInstance().socketConfig).toEqual(mockSocketConfig);
    });

    it("should return commonConfig correctly", (): void => {
        const mockCommonConfig = {someKey: "someValue"};

        (Config.getInstance() as any)._commonConfig = mockCommonConfig;

        expect(Config.getInstance().commonConfig).toEqual(mockCommonConfig);
    });

    it("should return stripeConfig correctly", (): void => {
        const mockStripeConfig = {apiKey: "sk_test_12345", webhookSecret: "whsec_67890"};

        (Config.getInstance() as any)._stripeConfig = mockStripeConfig;

        expect(Config.getInstance().stripeConfig).toEqual(mockStripeConfig);
    });

    it("should log error when configuration file is missing", (): void => {
        jest.spyOn(fs, "existsSync").mockReturnValue(false);

        Config.getInstance();

        expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("not found"));
    });
});

describe("Config Singleton", (): void => {
    beforeEach((): void => {
        jest.clearAllMocks();
    });

    it("should throw InstantiationError when instantiated directly", (): void => {
        expect((): Config => new Config((): void => {
        })).toThrow(InstantiationError);
    });

    it("should return the same instance", (): void => {
        const instance1: Config = Config.getInstance();
        const instance2: Config = Config.getInstance();
        expect(instance1).toBe(instance2);
    });
});
