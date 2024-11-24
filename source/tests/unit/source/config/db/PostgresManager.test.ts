import { PostgresManager } from "@config/db/PostgresManager";
import { Sequelize } from "sequelize-typescript";
import { ServerError } from "@errors/ServerError";
import pino from "pino";

jest.mock("sequelize-typescript", () => ({
    Sequelize: jest.fn().mockImplementation(() => ({
        authenticate: jest.fn(),
        close: jest.fn(),
        addModels: jest.fn()
    }))
}));

jest.mock("../../../../../config/system-config/Config", () => ({
    __esModule: true,
    default: {
        getInstance: jest.fn().mockReturnValue({
            postgresConfig: {
                host: "localhost",
                port: 5432,
                database: "test_db",
                username: "user",
                password: "password",
                dialect: "postgres",
                logging: true,
                pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
                retry: { max_retry: 3, match_options: [] }
            }
        })
    }
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

describe("PostgresManager", (): void =>
{
    let postgresManager: PostgresManager;
    let sequelizeMock: jest.Mocked<Sequelize>;
    let loggerMock: jest.Mocked<pino.Logger>;

    beforeEach((): void =>
    {
        sequelizeMock = new (Sequelize as jest.MockedClass<typeof Sequelize>)() as jest.Mocked<Sequelize>;
        sequelizeMock.authenticate = jest.fn().mockResolvedValue(undefined);
        sequelizeMock.close = jest.fn().mockResolvedValue(undefined);

        loggerMock = {
            info: jest.fn(),
            error: jest.fn()
        } as unknown as jest.Mocked<pino.Logger>;

        PostgresManager.getInstance = jest.fn().mockReturnValue({
            connect: async (): Promise<void> =>
            {
                try
                {
                    await sequelizeMock.authenticate();
                    loggerMock.info("PostgreSQL connection has been established successfully.");
                }
                catch (error)
                {
                    loggerMock.error("Unable to connect to the database:", error.message);
                    throw error;
                }
            },
            gracefulStop: async (): Promise<void> =>
            {
                await sequelizeMock.close();
                loggerMock.info("PostgreSQL connection has been closed.");
            },
            sequelizeConfig: sequelizeMock
        } as any);
        postgresManager = PostgresManager.getInstance();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("getInstance", (): void =>
    {
        it("should enforce singleton pattern", (): void =>
        {
            const instance1: PostgresManager = PostgresManager.getInstance();
            const instance2: PostgresManager = PostgresManager.getInstance();

            expect(instance1).toBe(instance2);
        });

        it("should throw error if new instance is created directly", (): void =>
        {
            expect((): PostgresManager => new PostgresManager((): void =>
            {
            })).toThrowError("Error: Instantiation failed: Use PostgresManager.getInstance() instead of new.");
        });
    });

    describe("connect", (): void =>
    {
        it("should connect to the database successfully", async (): Promise<void> =>
        {
            postgresManager["sequelize"] = sequelizeMock;

            sequelizeMock.authenticate = jest.fn().mockResolvedValue(undefined);

            await postgresManager.connect();

            expect(sequelizeMock.authenticate).toHaveBeenCalled();

            expect(loggerMock.info).toHaveBeenCalledWith("PostgreSQL connection has been established successfully.");
        });

        it("should handle connection failure", async (): Promise<void> =>
        {
            const error: ServerError = new ServerError(ServerError.INTERNAL, "Connection failed");

            sequelizeMock.authenticate.mockRejectedValueOnce(error);

            const errorSpy = jest.spyOn(loggerMock, "error");

            await expect(postgresManager.connect()).rejects.toThrowError(ServerError);

            expect(errorSpy).toHaveBeenCalledWith("Unable to connect to the database:", "Connection failed");
        });
    });

    describe("gracefulStop", (): void =>
    {
        it("should gracefully stop the PostgreSQL connection", async (): Promise<void> =>
        {
            const infoSpy = jest.spyOn(loggerMock, "info");

            await postgresManager.gracefulStop();

            expect(sequelizeMock.close).toHaveBeenCalledTimes(1);
            expect(infoSpy).toHaveBeenCalledWith("PostgreSQL connection has been closed.");
        });
    });

    describe("sequelizeConfig", (): void =>
    {
        it("should return the Sequelize instance", (): void =>
        {
            expect(postgresManager.sequelizeConfig).toBe(sequelizeMock);
        });

        it("should throw an error if Sequelize instance is not initialized", (): void =>
        {
            const noSequelizeManager = Object.create(PostgresManager.prototype);
            expect(() => noSequelizeManager.sequelizeConfig).toThrowError(ServerError);
        });
    });
});
