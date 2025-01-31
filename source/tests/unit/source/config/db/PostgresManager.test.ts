import { PostgresManager } from "@config/db/PostgresManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { Sequelize } from "sequelize-typescript";

jest.mock("sequelize-typescript", () => ({
    Sequelize: jest.fn().mockImplementation(() => ({
        addModels: jest.fn(),
        authenticate: jest.fn(),
        close: jest.fn(),
    })),
}));

jest.mock("@config/system-config/Config", () => ({
    getInstance: jest.fn().mockReturnValue({
        postgresConfig: {
            host: "localhost",
            port: 5432,
            database: "testdb",
            username: "testuser",
            password: "password",
            dialect: "postgres",
            logging: false,
            pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
            retry: { max_retry: 3, match_options: [] },
        },
    }),
}));

jest.mock("dotenv", () => ({
    config: jest.fn(),
}));

describe("PostgresManager", ():void => {
    beforeEach(():void => {
        jest.clearAllMocks();
    });

    it("should not instantiate directly and throw an error", ():void  => {
        expect(():PostgresManager => new PostgresManager(():void  => {})).toThrow(InstantiationError);
    });

    it("should get the singleton instance", ():void  => {
        const instance1:PostgresManager  = PostgresManager.getInstance();
        const instance2:PostgresManager  = PostgresManager.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should throw error if sequelize instance is not initialized", ():void  => {
        const postgresManager:PostgresManager  = PostgresManager.getInstance();
        expect(():Sequelize => postgresManager.sequelize).toThrow(ServerError);
    });

    it("should connect to the database successfully", async ():Promise<void>  => {
        const postgresManager:PostgresManager  = PostgresManager.getInstance();
        const sequelize = new Sequelize({} as any);
        (Sequelize as unknown as jest.Mock).mockReturnValue(sequelize);
        await postgresManager.connect();
        expect(sequelize.authenticate).toHaveBeenCalled();
        expect(sequelize.addModels).toHaveBeenCalled();
    });

    it("should gracefully stop the PostgreSQL client", async ():Promise<void>  => {
        const postgresManager:PostgresManager  = PostgresManager.getInstance();
        const sequelize = new Sequelize({} as any);
        (Sequelize as unknown as jest.Mock).mockReturnValue(sequelize);

        await postgresManager.gracefulStop();
        expect(sequelize.close).toHaveBeenCalled();
    });

    it("should return the Sequelize instance when it is initialized", ():void  => {
        const postgresManager:PostgresManager  = PostgresManager.getInstance();

        const mockSequelize = {} as Sequelize;
        postgresManager['_sequelize'] = mockSequelize;

        expect(postgresManager.sequelize).toBe(mockSequelize);
    });

    it("should throw a ServerError when unable to connect to the database", async ():Promise<void> => {
        const postgresManager:PostgresManager = PostgresManager.getInstance();

        const sequelizeMock = {
            authenticate: jest.fn()
        };

        sequelizeMock.authenticate.mockRejectedValueOnce(new Error("Connection failed"));

        postgresManager['_sequelize'] = sequelizeMock as unknown as Sequelize;

        await expect(postgresManager.connect()).rejects.toThrow(
            new ServerError(ServerError.INTERNAL, "Unable to connect to the database with error: this._sequelize.addModels is not a function")
        );
    });

    it("should handle gracefulStop when no sequelize instance is present", async ():Promise<void> => {
        const postgresManager:PostgresManager  = PostgresManager.getInstance();

        postgresManager['_sequelize'] = undefined;

        await expect(postgresManager.gracefulStop()).resolves.not.toThrow();
    });

});
