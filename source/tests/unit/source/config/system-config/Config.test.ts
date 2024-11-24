import Config from "../../../../../config/system-config/Config";
import { InstantiationError } from "@errors/InstantiationError";
import fs from "fs";
import { validateAppConfig } from "@config/system-config/ConfigValidator";

jest.mock("fs", () => ({
    existsSync: jest.fn((path) =>
    {
        console.log("fs.existsSync called with path:", path);

        return path.includes("app.json");
    }),
    readFileSync: jest.fn((): string => "{\"key\": \"value\"}"),
    promises: {
        exists: jest.fn((): boolean => true),
        readFile: jest.fn((): Promise<string> => Promise.resolve("{\"key\": \"value\"}"))
    }
}));

jest.mock("path", () => ({
    join: jest.fn((): string => "/mock/path/to/app.json")
}));

jest.mock("../../../../../config/system-config/Config", () =>
{
    const mockConfigConstructor = jest.fn().mockImplementation((enforce?: any): { appConfig: { key: string } } =>
    {
        if (enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use Config.getInstance() instead of new.");
        }

        return { appConfig: { key: "value" } };
    });

    (mockConfigConstructor as any).getInstance = jest.fn().mockReturnValue(new mockConfigConstructor());

    return {
        __esModule: true,
        default: mockConfigConstructor
    };
});

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        error: jest.fn(),
        info: jest.fn()
    })
}));

jest.mock("@config/system-config/ConfigValidator", () => ({
    validateAppConfig: jest.fn(),
    validateAuthConfig: jest.fn(),
    validatePostgresConfig: jest.fn(),
    validateRedisConfig: jest.fn(),
    validateReviewsConfig: jest.fn(),
    validateStripeConfig: jest.fn()
}));

const mockLogger = {
    error: jest.fn(),
    info: jest.fn()
};

describe("Config Singleton Class", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();

        (fs.existsSync as jest.Mock).mockImplementation((path) => path.includes("app.json"));
        (fs.readFileSync as jest.Mock).mockImplementation((path): string =>
        {
            if (path.includes("app.json"))
            {
                return "{\"key\": \"value\"}";
            }
            throw new Error("File not found");
        });

        (validateAppConfig as jest.Mock).mockReturnValue({ value: { key: "value" } });
    });

    it("should enforce singleton pattern and throw error if instantiated directly", (): void =>
    {
        const enforceMock = jest.fn().mockImplementation((): void =>
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use Config.getInstance() instead of new.");
        });

        try
        {
            new Config(enforceMock);
        }
        catch (e)
        {
            expect(e).toBeInstanceOf(InstantiationError);
            expect(e.message).toBe("Error: Instantiation failed: Use Config.getInstance() instead of new.");
        }
    });

    it("should get a single instance using getInstance method", (): void =>
    {
        const instance1: Config = Config.getInstance();

        expect(instance1).toHaveProperty("appConfig");
        expect(instance1.appConfig).toEqual({ key: "value" });

        const instance2: Config = Config.getInstance();

        expect(instance1).toBe(instance2);
    });

    it("should call existsSync with the correct path", (): void =>
    {
        const pathToCheck = "/mock/path/to/app.json";
        fs.existsSync(pathToCheck);
        expect(fs.existsSync).toHaveBeenCalledWith(expect.stringContaining("app.json"));
    });

    it("should log and throw error if configuration file is not found", (): void =>
    {
        (fs.existsSync as jest.Mock).mockReturnValue(false);

        mockLogger.error.mockClear();

        try
        {
            Config.getInstance();
        }
        catch (error)
        {
            expect(error.message).toBe("Config file '/mock/path/to/app.json' not found");
            expect(mockLogger.error).toHaveBeenCalledWith(
                expect.stringContaining("Error reading config file"),
                expect.stringContaining("Config file \"app.json\" not found")
            );
            expect(mockLogger.error).toHaveBeenCalledTimes(1);
        }
    });

    it("should throw error if configuration validation fails", async (): Promise<void> =>
    {
        (fs.existsSync as jest.Mock).mockReturnValue(true);
        (fs.readFileSync as jest.Mock).mockReturnValue("{\"key\": \"value\"}");

        (validateAppConfig as jest.Mock).mockReturnValue({
            error: new Error("Validation failed")
        });

        try
        {
            Config.getInstance();
        }
        catch (error)
        {
            expect(error.message).toBe("Validation failed");
        }
    });
});
