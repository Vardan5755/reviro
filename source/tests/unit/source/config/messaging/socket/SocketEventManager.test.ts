import { SocketEventManager } from "@config/messaging/socket/SocketEventManager";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { Socket, Server as SocketIOServer } from "socket.io";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";

const logger: pino.Logger = createLogger(module);

jest.mock("socket.io");
jest.mock("@config/messaging/socket/SocketManager");
jest.mock("@modules/notification-service/messaging/socket/impl/SocketEventHandlerImpl");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn(),
        warn: jest.fn()
    })
}));

let mockSocketIO = SocketIOServer as unknown as jest.Mock;

describe("SocketEventManager", (): void =>
{
    let socketManagerMock: jest.Mocked<SocketManager>;
    let socketMock: jest.Mocked<Socket>;
    let socketEventManager: SocketEventManager;
    let mockSocket: any;

    beforeEach((): void =>
    {
        socketMock = {
            io: { removeAllListeners: jest.fn() },
            on: jest.fn(),
            emit: jest.fn(),
            removeAllListeners: jest.fn()
        } as unknown as jest.Mocked<Socket>;

        socketManagerMock = {
            _io: socketMock
        } as unknown as jest.Mocked<SocketManager>;

        SocketManager.getInstance = jest.fn().mockReturnValue(socketManagerMock);

        mockSocket = {
            id: "socket-id",
            on: jest.fn(),
            emit: jest.fn()
        };

        const mockIoInstance = {
            on: jest.fn((event: string, callback: Function): void =>
            {
                if (event === "connection")
                {
                    callback(mockSocket);
                }
            }),
            emit: jest.fn()
        };

        mockSocketIO.mockReturnValue(mockIoInstance);

        socketEventManager = SocketEventManager.getInstance();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw an error when instantiated directly", (): void =>
    {
        expect((): void =>
        {
            new (SocketEventManager as any)();
        }).toThrow("Use SocketEventManager.getInstance() instead of new.");
    });

    it("should return the singleton instance", (): void =>
    {
        const instance1: SocketEventManager = SocketEventManager.getInstance();
        const instance2: SocketEventManager = SocketEventManager.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should throw an error if Socket.IO server is not initialized", async (): Promise<void> =>
    {
        socketManagerMock["_io"] = undefined;

        await expect(socketEventManager.connect()).rejects.toThrow("Socket.IO server is not initialized.");
        expect(logger.error).toHaveBeenCalledWith("Socket.IO server is not initialized. Cannot register events.");
    });

    it("should call the handler function when event is emitted", async (): Promise<void> =>
    {
        const mockHandler = jest.fn().mockResolvedValue(undefined);
        const socketMock = { on: jest.fn() } as unknown as jest.Mocked<Socket>;

        socketEventManager["onEvent"](socketMock, SocketEvents.SELF_ONBOARDING_FIRST_VISIT, mockHandler);

        const eventData = { key: "value" };
        await socketMock.on.mock.calls[0][1](eventData);

        expect(mockHandler).toHaveBeenCalledWith(eventData, socketMock);
        expect(logger.info).toHaveBeenCalledWith(`Received event: ${SocketEvents.SELF_ONBOARDING_FIRST_VISIT}, Data: ${JSON.stringify(eventData)}`);
    });

    it("should log an error and emit an error message when handler throws", async (): Promise<void> =>
    {
        const mockHandler = jest.fn().mockRejectedValue(new Error("Handler failed"));
        const socketMock = { on: jest.fn(), emit: jest.fn() } as unknown as jest.Mocked<Socket>;

        socketEventManager["onEvent"](socketMock, SocketEvents.SELF_ONBOARDING_FIRST_VISIT, mockHandler);

        const eventData = { key: "value" };
        await socketMock.on.mock.calls[0][1](eventData);

        expect(mockHandler).toHaveBeenCalledWith(eventData, socketMock);
        expect(logger.error).toHaveBeenCalledWith(`Error handling event ${SocketEvents.SELF_ONBOARDING_FIRST_VISIT}:`, expect.any(Error));
        expect(socketMock.emit).toHaveBeenCalledWith(
            `${SocketEvents.SELF_ONBOARDING_FIRST_VISIT}:error`,
            { success: false, message: "Internal server error" }
        );
    });

    it("should log a warning and return if SocketEventManager is not initialized during gracefulStop", async (): Promise<void> =>
    {
        socketEventManager["_io"] = undefined;

        await socketEventManager.gracefulStop();

        expect(logger.warn).toHaveBeenCalledWith("SocketEventManager is not initialized.");
    });

    it("should remove all listeners and log successful stop when SocketEventManager is initialized during gracefulStop", async (): Promise<void> =>
    {
        const removeAllListenersMock = jest.fn();
        socketEventManager["_io"] = {
            io: { removeAllListeners: removeAllListenersMock }
        } as unknown as jest.Mocked<SocketManager>;

        await socketEventManager.gracefulStop();

        expect(removeAllListenersMock).toHaveBeenCalled();

        expect(logger.info).toHaveBeenCalledWith("SocketEventManager stopped successfully.");
    });

    it("should register events correctly", (): void =>
    {
        const eventHandlerMock = {
            handleSelfOnboardingFirstVisitEvent: jest.fn()
        };

        socketEventManager["eventHandler"] = eventHandlerMock;

        const onEventMock = jest.fn();
        jest.spyOn(socketEventManager as any, "onEvent").mockImplementation(onEventMock);

        const socketMock = {} as jest.Mocked<Socket>;

        socketEventManager["registerEvents"](socketMock);

        expect(onEventMock).toHaveBeenCalledWith(
            socketMock,
            SocketEvents.SELF_ONBOARDING_FIRST_VISIT,
            eventHandlerMock.handleSelfOnboardingFirstVisitEvent
        );
    });

    describe("connect", (): void =>
    {
        let mockIoInstance: any;

        beforeEach((): void =>
        {
            mockSocket = {
                id: "test-socket-id",
                on: jest.fn(),
                emit: jest.fn()
            };

            mockIoInstance = {
                on: jest.fn((event: string, callback: Function) =>
                {
                    if (event === "connection")
                    {
                        callback(mockSocket);
                    }
                }),
                emit: jest.fn()
            };

            mockSocketIO = jest.fn().mockReturnValue(mockIoInstance);

            socketManagerMock = {
                _io: mockIoInstance as unknown as SocketIOServer,
                get io()
                {
                    return this._io;
                }
            } as unknown as jest.Mocked<SocketManager>;

            jest.spyOn(SocketManager, "getInstance").mockReturnValue(socketManagerMock);

            socketEventManager = SocketEventManager.getInstance();
        });

        it("should initialize and listen for events, handling connections and disconnections", async (): Promise<void> =>
        {
            jest.spyOn(socketEventManager as any, "registerEvents").mockImplementation(jest.fn());

            await socketEventManager.connect();

            expect(mockIoInstance.on).toHaveBeenCalledWith("connection", expect.any(Function));

            expect(logger.info).toHaveBeenCalledWith("SocketEventManager initialized and listening for events.");

            expect(logger.info).toHaveBeenCalledWith("Client connected", "test-socket-id");

            expect(socketEventManager["registerEvents"]).toHaveBeenCalledWith(mockSocket);

            const disconnectCallback: any = mockSocket.on.mock.calls.find((call: any) => call[0] === "disconnect")[1];
            disconnectCallback();

            expect(logger.info).toHaveBeenCalledWith("Client disconnected", "test-socket-id");
        });
    });
});
