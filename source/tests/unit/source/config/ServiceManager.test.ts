import { ServiceManager } from "@config/ServiceManager";
import { createLogger } from "@utils/logger/Log";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

jest.spyOn(process, "exit").mockImplementation(((code: number): void =>
{
}) as never);

describe("ServiceManager", (): void =>
{
    let serviceManager: ServiceManager;
    let connectMock: jest.Mock;
    let gracefulStopMock: jest.Mock;

    beforeEach((): void =>
    {
        connectMock = jest.fn();
        gracefulStopMock = jest.fn();

        class TestServiceManager extends ServiceManager
        {
            public connect = connectMock;
            public gracefulStop = gracefulStopMock;
        }

        serviceManager = new TestServiceManager();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("initialize", (): void =>
    {
        it("should call connect and log success on successful connection", async (): Promise<void> =>
        {
            connectMock.mockResolvedValueOnce(undefined);

            await serviceManager.initialize();

            expect(connectMock).toHaveBeenCalled();
            expect(createLogger().info).toHaveBeenCalledWith(
                `${serviceManager.constructor.name} connected successfully`
            );
        });

        it("should log error and exit process on connection failure", async (): Promise<void> =>
        {
            const errorMessage: string = "Connection failed";
            connectMock.mockRejectedValueOnce(new Error(errorMessage));

            await serviceManager.initialize();

            expect(connectMock).toHaveBeenCalled();
            expect(createLogger().error).toHaveBeenCalledWith(
                `Failed to connect to ${serviceManager.constructor.name}: ${errorMessage}`
            );
            expect(process.exit).toHaveBeenCalledWith(1);
        });
    });

    describe("shutdown", (): void =>
    {
        it("should call gracefulStop and log success on successful shutdown", async (): Promise<void> =>
        {
            gracefulStopMock.mockResolvedValueOnce(undefined);

            await serviceManager.shutdown();

            expect(gracefulStopMock).toHaveBeenCalled();
            expect(createLogger().info).toHaveBeenCalledWith(
                `${serviceManager.constructor.name} closed successfully`
            );
        });

        it("should log error on shutdown failure", async (): Promise<void> =>
        {
            const errorMessage: string = "Shutdown failed";
            gracefulStopMock.mockRejectedValueOnce(new Error(errorMessage));

            await serviceManager.shutdown();

            expect(gracefulStopMock).toHaveBeenCalled();
            expect(createLogger().error).toHaveBeenCalledWith(
                `Failed to close ${serviceManager.constructor.name}:`,
                errorMessage
            );
        });
    });
});
