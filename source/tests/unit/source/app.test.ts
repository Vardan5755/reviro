import { Constants } from '@common/io/Constants';
import { PostgresManager } from '@config/db/PostgresManager';
import { SocketManager } from '@config/messaging/socket/SocketManager';
import { ServiceManager } from '@config/ServiceManager';
import { createLogger } from '@utils/logger/Log';
import dotenv from 'dotenv';
import pino from 'pino';
import { App } from '../../../app';

const logger: pino.Logger = createLogger(module);
const mockServiceManager = {
    shutdown: jest.fn()
};

jest.mock("fs", () => ({
    ...jest.requireActual("fs"),
    readFileSync: jest.fn().mockImplementation((path: any) =>
    {
        if (path.includes("key"))
        {
            return Buffer.from(`-----BEGIN PRIVATE KEY-----
MIICdgIBADANBgkqhkiG9w0BAQEFAASCAmAwggJkAgEAAoGBALtLV5yD7dP9JovR...
-----END PRIVATE KEY-----`, "utf-8");
        }
        else if (path.includes("cert"))
        {
            return Buffer.from(`-----BEGIN CERTIFICATE-----
MIIC+jCCAeKgAwIBAgIJAORgZ+uv/sMfMA0GCSqGSIb3DQEBCwUAMHoxCzAJBgNV...
-----END CERTIFICATE-----`, "utf-8");
        }
        throw new Error("File not found");
    })
}));

jest.mock("@config/db/PostgresManager", () => ({
    PostgresManager: {
        getInstance: jest.fn().mockReturnValue({
            sequelize: {
                sync: jest.fn().mockResolvedValue(void 0)
            }
        })
    }
}));

jest.mock("@config/ServiceManager", () => ({
    ServiceManager: jest.fn().mockImplementation(() => mockServiceManager)
}));

jest.mock("bcryptjs", () => ({
    hash: jest.fn().mockResolvedValue("mockHashedPassword"),
    compare: jest.fn().mockResolvedValue(true)
}));

jest.mock("@config/messaging/socket/SocketManager", () => ({
    SocketManager: jest.fn().mockImplementation(() => ({
        initialize: jest.fn().mockResolvedValue(void 0),
        shutdown: jest.fn().mockResolvedValue(void 0),
        connect: jest.fn(),
        gracefulStop: jest.fn()
    }))
}));

jest.mock("@config/system-config/Config", () => ({
    getInstance: jest.fn().mockReturnValue({
        commonConfig: {
            request_body_limit: "10mb"
        }
    })
}));

jest.mock("@config/messaging/socket/SocketEventManager", () => ({
    SocketEventManager: {
        getInstance: jest.fn().mockReturnValue({
            initialize: jest.fn().mockResolvedValue(void 0)
        })
    }
}));

jest.mock("puppeteer", () => ({
    launch: jest.fn().mockResolvedValue({
        newPage: jest.fn().mockResolvedValue({
            close: jest.fn()
        })
    }),
    getConfiguration: jest.fn().mockReturnValue({
        logLevel: "silent"
    })
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

jest.mock("@config/rabbit/RabbitConfig", () => ({
    rabbitExchangeConfig: {
        systemChangesExchangeName: "mockSystemChangesExchangeName",
        exchangeType: "mockExchangeType"
    }
}));

jest.mock("stripe", () =>
{
    return jest.fn().mockImplementation(() => ({
        charges: {
            create: jest.fn().mockResolvedValue({ id: "charge-id" })
        }
    }));
});

jest.mock("prom-client", () => ({
    Histogram: jest.fn(() => ({
        labels: jest.fn().mockReturnThis(),
        observe: jest.fn()
    })),
    Counter: jest.fn(() => ({
        inc: jest.fn()
    })),
    collectDefaultMetrics: jest.fn()
}));

jest.mock("https", () => ({
    createServer: jest.fn().mockReturnValue({
        listen: jest.fn(),
        close: jest.fn()
    })
}));

jest.mock("cosmiconfig", () => ({
    cosmiconfigSync: jest.fn().mockReturnValue({
        search: jest.fn().mockResolvedValue({ config: {} })
    })
}));

jest.mock("node-cron", () => ({
    schedule: jest.fn(() => ({
        stop: jest.fn()
    }))
}));

dotenv.config();

describe("App", (): void =>
{
    let app: App;
    let mockServiceManager: ServiceManager;
    let mockSocketManager: SocketManager;

    beforeEach((): void =>
    {
        mockServiceManager = {
            initialize: jest.fn().mockResolvedValue(void 0),
            shutdown: jest.fn().mockResolvedValue(void 0)
        } as unknown as ServiceManager;

        mockSocketManager = {
            initialize: jest.fn().mockResolvedValue(void 0),
            shutdown: jest.fn().mockResolvedValue(void 0)
        } as unknown as SocketManager;

        app = new App(mockSocketManager, mockServiceManager);
    });

    test("should setup middlewares correctly", (): void =>
    {
        const mockUse = jest.fn();
        app["app"].use = mockUse;

        app["setupMiddlewares"]();
        expect(mockUse).toHaveBeenCalledWith(expect.anything());
    });

    test("should setup routes correctly", (): void =>
    {
        const mockUse = jest.fn();
        app["app"].use = mockUse;

        app["setupRoutes"]();
        expect(mockUse).toHaveBeenCalledWith("/api/v1", expect.anything());
    });

    test("should initialize static paths", (): void =>
    {
        const mockUse = jest.fn();
        app["app"].use = mockUse;

        app["initializeStaticPaths"]();
        expect(mockUse).toHaveBeenCalledWith("/uploads", expect.anything());
        expect(mockUse).toHaveBeenCalledWith("/templates", expect.anything());
        expect(mockUse).toHaveBeenCalledWith("/certificates", expect.anything());
        expect(mockUse).toHaveBeenCalledWith("/assets", expect.anything());
    });

    test("should initialize SocketManager and other service managers", async (): Promise<void> =>
    {
        app = new App(mockSocketManager, mockServiceManager);

        await app["initializeManagers"]();

        expect(mockSocketManager.initialize).toHaveBeenCalledWith(app["server"]);
        expect(mockServiceManager.initialize).toHaveBeenCalledWith(app["server"]);

        const socketEventManager: any = require("@config/messaging/socket/SocketEventManager").SocketEventManager.getInstance();
        expect(socketEventManager.initialize).toHaveBeenCalled();
    });

    describe("shutdown", (): void =>
    {
        let app: App;
        let mockServiceManager1: ServiceManager;
        let mockServiceManager2: ServiceManager;

        beforeEach((): void =>
        {
            mockServiceManager1 = {
                shutdown: jest.fn().mockResolvedValue(void 0)
            } as unknown as ServiceManager;

            mockServiceManager2 = {
                shutdown: jest.fn().mockResolvedValue(void 0)
            } as unknown as ServiceManager;

            app = new App(mockSocketManager, mockServiceManager);
            app["serviceManagers"] = [
                mockServiceManager1,
                mockServiceManager2
            ];
        });

        afterEach((): void =>
        {
            jest.clearAllMocks();
        });

        test("should shut down all service managers and exit the process", async (): Promise<void> =>
        {
            const exitSpy = jest.spyOn(process, "exit").mockImplementation((code?: number | string) =>
            {
                throw new Error(`Process exited with code: ${code}`);
            });

            try
            {
                await app["shutdown"]();
            }
            catch (error)
            {
                expect(mockServiceManager1.shutdown).toHaveBeenCalled();
                expect(mockServiceManager2.shutdown).toHaveBeenCalled();

                expect(exitSpy).toHaveBeenCalledWith(0);
            }
        });
    });

    describe("App.listen", (): void =>
    {
        let app: App;

        beforeEach((): void =>
        {
            process.env.APP_PORT = "4000";

            app = new App({} as any, {} as any);
            app["initializeManagers"] = jest.fn().mockResolvedValue(void 0);
            app["server"] = {
                listen: jest.fn((port: any, callback: any): any => callback())
            } as any;
            app["shutdown"] = jest.fn();
        });

        afterEach((): void =>
        {
            jest.clearAllMocks();
        });

        test("should start the server successfully", async (): Promise<void> =>
        {
            await app.listen();

            expect(app["initializeManagers"]).toHaveBeenCalled();
            expect(app["server"].listen).toHaveBeenCalledWith(4000, expect.any(Function));
            expect(PostgresManager.getInstance().sequelize.sync).toHaveBeenCalledWith({ force: false });
            expect(logger.info).toHaveBeenCalledWith("Database & tables created!");
        });

        test.skip("should log an error when database sync fails", async (): Promise<void> =>
        {
            const syncError = new Error("Database sync failed");
            jest.spyOn(PostgresManager.getInstance().sequelize, "sync").mockRejectedValue(syncError);

            await app.listen();

            expect(logger.error).toHaveBeenCalled();
        });

        test("should log an error and exit process on failure", async (): Promise<void> =>
        {
            const error = new Error("Initialization failed");
            app["initializeManagers"] = jest.fn().mockRejectedValue(error);
            const exitSpy = jest.spyOn(process, "exit").mockImplementation((): never =>
            {
                throw new Error("Process exited");
            });

            await expect(app.listen()).rejects.toThrow("Process exited");

            expect(logger.error).toHaveBeenCalledWith(`Failed to initialize services or start the server: ${error.message}`);
            expect(exitSpy).toHaveBeenCalledWith(1);
        });

        test("should bind shutdown handlers for SIGINT and SIGTERM", async (): Promise<void> =>
        {
            jest.spyOn(process, "on");

            await app.listen();

            expect(process.on).toHaveBeenCalledWith(Constants.SIGINT, expect.any(Function));
            expect(process.on).toHaveBeenCalledWith(Constants.SIGTERM, expect.any(Function));
        });
    });
});
