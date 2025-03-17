import { SocketManager } from "@config/messaging/socket/SocketManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { SocketError } from "@errors/SocketError";
import {
    AuthenticationService
} from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { createLogger } from "@utils/logger/Log";
import dotenv from "dotenv";
import http from "http";
import pino from "pino";
import { Server as SocketIOServer } from "socket.io";

const logger: pino.Logger = createLogger(module);
dotenv.config();

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));

jest.mock("socket.io");

const mockSocketIO = SocketIOServer as unknown as jest.Mock;

describe("SocketManager", (): void =>
{
    let socketManager: SocketManager;
    let mockServer: http.Server;
    let mockSocket: any;
    const mockNext = jest.fn();

    beforeEach((): void =>
    {
        socketManager = SocketManager.getInstance();
        mockServer = new http.Server();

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
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
        socketManager["_io"] = null;
    });

    it("should throw an error when instantiated directly", (): void =>
    {
        expect((): SocketManager => new SocketManager((): void =>
        {})).toThrow(InstantiationError);
    });

    it("should log a warning when trying to gracefully stop without a Socket.IO instance", async (): Promise<void> =>
    {
        socketManager["_io"] = null;

        await socketManager.gracefulStop();

        expect(logger.warn).toHaveBeenCalledWith("Socket.IO server is not initialized.");
    });

    it("should return the same instance on subsequent calls to getInstance()", (): void =>
    {
        const instance1: SocketManager = SocketManager.getInstance();
        const instance2: SocketManager = SocketManager.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should log an error when a connect_error occurs", async (): Promise<void> =>
    {
        const mockIoInstance = {
            on: jest.fn(),
            emit: jest.fn(),
            use: jest.fn()
        };

        mockSocketIO.mockReturnValue(mockIoInstance);

        await socketManager.connect(mockServer);

        // Find the connect_error event handler and trigger it with a mock error
        const connectErrorHandler = mockIoInstance.on.mock.calls.find(
            (call) => call[0] === "connect_error"
        )?.[1];

        const mockError = new Error("Mock connection error");

        if (connectErrorHandler)
        {
            connectErrorHandler(mockError);
        }

        expect(logger.error).toHaveBeenCalledWith(`Socket.IO server error: ${mockError.message}`);
    });

    it("should connect the Socket.IO server to the provided HTTP server", async (): Promise<void> =>
    {
        const mockIoInstance = {
            on: jest.fn(),
            emit: jest.fn(),
            use: jest.fn()
        };
        mockSocketIO.mockReturnValue(mockIoInstance);

        await socketManager.connect(mockServer);

        expect(mockSocketIO).toHaveBeenCalledTimes(1);
        expect(mockIoInstance.on).toHaveBeenCalledWith("connection", expect.any(Function));
        expect(mockIoInstance.use).toHaveBeenCalled();
    });

    it("should reject with an error if the authorization header is missing", async (): Promise<void> =>
    {
        const mockSocket = {
            handshake: {
                headers: {}
            }
        };

        const mockIoInstance = {
            on: jest.fn(),
            use: jest.fn().mockImplementation((handler: any): void =>
            {
                handler(mockSocket, mockNext);
            }),
            emit: jest.fn()
        };

        mockSocketIO.mockReturnValue(mockIoInstance);

        await socketManager.connect(mockServer);

        expect(mockNext).toHaveBeenCalledWith(new SocketError(SocketError.NOT_AUTHORIZED, "Authorization header missing or malformed"));

        expect(mockIoInstance.on).toHaveBeenCalledWith("connection", expect.any(Function));
    });

    it("should reject with an error if the authorization header is malformed", async (): Promise<void> =>
    {
        const mockSocket = {
            handshake: {
                headers: {
                    authorization: "Bearer"
                }
            }
        };

        const mockIoInstance = {
            on: jest.fn(),
            use: jest.fn().mockImplementation((handler: any): void =>
            {
                handler(mockSocket, mockNext);
            }),
            emit: jest.fn()
        };

        mockSocketIO.mockReturnValue(mockIoInstance);

        await socketManager.connect(mockServer);

        expect(mockNext).toHaveBeenCalledWith(new SocketError(SocketError.NOT_AUTHORIZED, "Authorization header missing or malformed"));

        expect(mockIoInstance.on).toHaveBeenCalledWith("connection", expect.any(Function));
    });

    it("should pass if the authorization header is valid", async (): Promise<void> =>
    {
        const mockSocket = {
            handshake: {
                headers: {
                    authorization: "Bearer valid_token"
                }
            }
        };

        jest.spyOn(AuthenticationService, "verifyJwt").mockReturnValue({ userId: 123 } as any);

        const mockIoInstance = {
            on: jest.fn(),
            use: jest.fn().mockImplementation((handler: any) =>
            {
                handler(mockSocket, mockNext);
            }),
            emit: jest.fn()
        };

        mockSocketIO.mockReturnValue(mockIoInstance);

        await socketManager.connect(mockServer);

        expect(mockNext).toHaveBeenCalledWith();
        expect((mockSocket as any).verified_user).toEqual({ userId: 123 });

        expect(mockIoInstance.on).toHaveBeenCalledWith("connection", expect.any(Function));
    });

    it("should throw an error when attempting to connect after already being connected", async (): Promise<void> =>
    {
        const mockIoInstance = { on: jest.fn(), emit: jest.fn() };
        socketManager["_io"] = mockIoInstance as any;

        await expect(socketManager.connect(mockServer)).rejects.toThrow(ServerError);
    });

    it("should gracefully stop the Socket.IO server", async (): Promise<void> =>
    {
        const mockIoInstance = { removeAllListeners: jest.fn(), close: jest.fn() };
        socketManager["_io"] = mockIoInstance as any;

        await socketManager.gracefulStop();

        expect(mockIoInstance.removeAllListeners).toHaveBeenCalled();
        expect(mockIoInstance.close).toHaveBeenCalled();
        expect(socketManager["_io"]).toBeNull();
    });

    it("should broadcast a message to all clients", (): void =>
    {
        const mockIoInstance = { emit: jest.fn() };
        socketManager["_io"] = mockIoInstance as any;

        socketManager.broadcast("test_event", { message: "Hello World" });

        expect(mockIoInstance.emit).toHaveBeenCalledWith("test_event", { message: "Hello World" });
    });

    it("should throw an error when broadcasting without an initialized Socket.IO server", (): void =>
    {
        socketManager["_io"] = null;

        expect((): void => socketManager.broadcast("test_event", { message: "Hello World" }))
            .toThrow(ServerError);
    });

    it("should handle client connection and disconnection", async (): Promise<void> =>
    {
        const mockSocket = {
            id: "socket-id",
            on: jest.fn((event: string, callback: Function): void =>
            {
                if (event === "disconnect")
                {
                    disconnectHandler = callback;
                }
            }),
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
            emit: jest.fn(),
            use: jest.fn()
        };

        mockSocketIO.mockReturnValue(mockIoInstance);

        let disconnectHandler: Function;

        await socketManager.connect(mockServer);

        expect(mockIoInstance.on).toHaveBeenCalledWith("connection", expect.any(Function));

        disconnectHandler();

        expect(logger.info).toHaveBeenCalledWith("Client connected", "socket-id");
        expect(logger.info).toHaveBeenCalledWith("Client disconnected", "socket-id");

        expect(mockIoInstance.use).toHaveBeenCalled();
    });

    it("should call next with error when an exception is thrown", async (): Promise<void> =>
    {
        const mockSocket = {
            handshake: {
                headers: {
                    authorization: "Bearer valid_token"
                }
            }
        };

        jest.spyOn(AuthenticationService, "verifyJwt").mockImplementation((): never =>
        {
            throw new Error("Mock error");
        });

        const mockIoInstance = {
            on: jest.fn(),
            use: jest.fn().mockImplementation((handler: any): void =>
            {
                handler(mockSocket, mockNext);
            }),
            emit: jest.fn()
        };

        mockSocketIO.mockReturnValue(mockIoInstance);

        await socketManager.connect(mockServer);

        expect(mockNext).toHaveBeenCalledWith(new Error("Mock error"));

        expect(mockIoInstance.on).toHaveBeenCalledWith("connection", expect.any(Function));
    });

    it("should return the Socket.IO instance if initialized", (): void =>
    {
        const mockIoInstance = { emit: jest.fn() };
        socketManager["_io"] = mockIoInstance as any;

        expect(socketManager.io).toBe(mockIoInstance);
    });

    it("should throw a ServerError when the Socket.IO instance is not initialized", (): void =>
    {
        socketManager["_io"] = null;

        expect(() => socketManager.io).toThrow(ServerError);
        expect(() => socketManager.io).toThrow("Socket.IO server instance not initialized.");
    });
});
