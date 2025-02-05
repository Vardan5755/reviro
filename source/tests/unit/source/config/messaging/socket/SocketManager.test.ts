import { SocketManager } from "@config/messaging/socket/SocketManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import dotenv from "dotenv";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";

const logger: pino.Logger = createLogger(module);
dotenv.config();

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn(),
    })
}));

jest.mock('socket.io');

const mockSocketIO = SocketIOServer as unknown as jest.Mock;

describe('SocketManager', (): void => {
    let socketManager: SocketManager;
    let mockServer: http.Server;
    let mockSocket: any;

    beforeEach((): void => {
        socketManager = SocketManager.getInstance();
        mockServer = new http.Server();

        mockSocket = {
            id: 'socket-id',
            on: jest.fn(),
            emit: jest.fn(),
        };

        const mockIoInstance = {
            on: jest.fn((event: string, callback: Function):void => {
                if (event === "connection") {
                    callback(mockSocket);
                }
            }),
            emit: jest.fn(),
        };

        mockSocketIO.mockReturnValue(mockIoInstance);
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    it('should throw an error when instantiated directly', (): void => {
        expect((): SocketManager => new SocketManager((): void => {})).toThrow(InstantiationError);
    });

    it('should log a warning when trying to gracefully stop without a Socket.IO instance', async (): Promise<void> => {
        socketManager['_io'] = null;

        await socketManager.gracefulStop();

        expect(logger.warn).toHaveBeenCalledWith("Socket.IO server is not initialized.");
    });

    it('should return the same instance on subsequent calls to getInstance()', (): void => {
        const instance1: SocketManager = SocketManager.getInstance();
        const instance2: SocketManager = SocketManager.getInstance();
        expect(instance1).toBe(instance2);
    });

    it('should connect the Socket.IO server to the provided HTTP server', async (): Promise<void> => {
        const mockIoInstance = { on: jest.fn(), emit: jest.fn() };
        mockSocketIO.mockReturnValue(mockIoInstance);

        await socketManager.connect(mockServer);

        expect(mockSocketIO).toHaveBeenCalledTimes(1);
        expect(mockIoInstance.on).toHaveBeenCalledWith('connection', expect.any(Function));
    });

    it('should throw an error when attempting to connect after already being connected', async (): Promise<void> => {
        const mockIoInstance = { on: jest.fn(), emit: jest.fn() };
        socketManager['_io'] = mockIoInstance as any;

        await expect(socketManager.connect(mockServer)).rejects.toThrow(ServerError);
    });

    it('should gracefully stop the Socket.IO server', async (): Promise<void> => {
        const mockIoInstance = { removeAllListeners: jest.fn(), close: jest.fn() };
        socketManager['_io'] = mockIoInstance as any;

        await socketManager.gracefulStop();

        expect(mockIoInstance.removeAllListeners).toHaveBeenCalled();
        expect(mockIoInstance.close).toHaveBeenCalled();
        expect(socketManager['_io']).toBeNull();
    });

    it('should broadcast a message to all clients', (): void => {
        const mockIoInstance = { emit: jest.fn() };
        socketManager['_io'] = mockIoInstance as any;

        socketManager.broadcast('test_event', { message: 'Hello World' });

        expect(mockIoInstance.emit).toHaveBeenCalledWith('test_event', { message: 'Hello World' });
    });

    it('should throw an error when broadcasting without an initialized Socket.IO server', (): void => {
        socketManager['_io'] = null;

        expect((): void => socketManager.broadcast('test_event', { message: 'Hello World' }))
            .toThrow(ServerError);
    });

    it('should handle client connection and disconnection', async (): Promise<void> => {
        const mockSocket = {
            id: 'socket-id',
            on: jest.fn((event: string, callback: Function):void => {
                if (event === 'disconnect') {
                    disconnectHandler = callback;
                }
            }),
            emit: jest.fn(),
        };

        const mockIoInstance = {
            on: jest.fn((event: string, callback: Function):void => {
                if (event === 'connection') {
                    callback(mockSocket);
                }
            }),
            emit: jest.fn(),
        };

        mockSocketIO.mockReturnValue(mockIoInstance);

        let disconnectHandler: Function;

        await socketManager.connect(mockServer);

        expect(mockIoInstance.on).toHaveBeenCalledWith('connection', expect.any(Function));

        disconnectHandler();

        expect(logger.info).toHaveBeenCalledWith("Client connected", "socket-id");

        expect(logger.info).toHaveBeenCalledWith("Client disconnected", "socket-id");
    });

});
