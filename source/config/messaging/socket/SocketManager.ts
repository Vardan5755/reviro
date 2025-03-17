import { ServiceManager } from "@config/ServiceManager";
import Config from "@config/system-config/Config";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { SocketError } from "@errors/SocketError";
import {
    AuthenticationService
} from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { CorsUtils } from "@utils/cors/CorsUtils";
import { createLogger } from "@utils/logger/Log";
import dotenv from "dotenv";
import http from "http";
import pino from "pino";
import { Socket, Server as SocketIOServer } from "socket.io";
import { ExtendedError } from "socket.io/dist/namespace";

dotenv.config();

const logger: pino.Logger = createLogger(module);

/**
 * SocketManager is a singleton class responsible for managing the Socket.IO server.
 * It provides methods to configure, handle client connections, and broadcast messages.
 */
export class SocketManager extends ServiceManager
{
    /**
     * Singleton instance of the SocketManager class.
     *
     * @private
     */
    private static instance: SocketManager;

    /**
     * The Socket.IO server instance.
     *
     * @private
     */
    private _io: SocketIOServer | null = null;

    /**
     * Constructs a new SocketManager instance.
     * Initializes the SocketManager with the provided HTTP server.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(
                InstantiationError.NOT_INSTANTIABLE,
                "Error: Instantiation failed: Use SocketManager.getInstance() instead of new."
            );
        }
    }

    /**
     * Gets the single instance of the SocketManager class.
     * @returns The single instance of the SocketManager class.
     */
    public static getInstance(): SocketManager
    {
        if (!SocketManager.instance)
        {
            SocketManager.instance = new SocketManager(Enforce);
        }

        return SocketManager.instance;
    }

    /**
     * Connects the Socket.IO server to the provided HTTP server.
     * Configures CORS and sets up event listeners.
     *
     * @param server - The HTTP server to attach the Socket.IO server to.
     * @throws Will throw an error if the server is already connected.
     */
    public async connect(server: http.Server): Promise<void>
    {
        return new Promise((resolve: (value: (PromiseLike<void> | void)) => void, reject: (reason?: any) => void): void =>
        {
            if (this._io)
            {
                throw new ServerError(
                    ServerError.INTERNAL,
                    "Socket.IO server is already connected."
                );
            }

            this._io = new SocketIOServer(server, {
                path: process.env.SOCKET_PATH || Config.getInstance().socketConfig.socket_path,
                cors: CorsUtils.setupCorsSocket()
            });

            this._io.use(async (socket: Socket, next: (err?: ExtendedError) => void): Promise<void> =>
            {
                try
                {
                    const token: string = socket.handshake?.headers?.authorization?.split(" ")[1];

                    if (!token)
                    {
                        next(new SocketError(SocketError.NOT_AUTHORIZED, "Authorization header missing or malformed"));

                        return;
                    }

                    (socket as any).verified_user = AuthenticationService.verifyJwt(token, false);

                    next();
                }
                catch (error)
                {
                    next(error);
                }
            });

            this._io.on("connection", (socket: Socket) =>
            {
                logger.info("Client connected", socket.id);

                socket.on("disconnect", () =>
                {
                    logger.info("Client disconnected", socket.id);
                });
            });

            this._io.on("connect_error", (error: Error) =>
            {
                logger.error(`Socket.IO server error: ${error.message}`);
            });

            logger.info("Socket.IO server connected successfully.");

            resolve();
        });
    }

    /**
     * Gracefully stops the Socket.IO server by removing all listeners and closing connections.
     */
    public async gracefulStop(): Promise<void>
    {
        if (!this._io)
        {
            logger.warn("Socket.IO server is not initialized.");

            return;
        }

        this._io.removeAllListeners();
        await this._io.close();
        this._io = null;

        logger.info("Socket.IO server stopped successfully.");
    }

    /**
     * Broadcasts a message to all connected clients.
     *
     * @param event - The event name to broadcast.
     * @param message - The message to broadcast.
     * @throws Will throw an error if the Socket.IO server is not initialized.
     */
    public broadcast(event: string, message: {}): void
    {
        if (!this._io)
        {
            throw new ServerError(
                ServerError.INTERNAL,
                "Socket.IO server instance not initialized."
            );
        }

        this._io.emit(event, message);
    }

    /**
     * Gets the Socket.IO server instance.
     *
     * @returns {SocketIOServer} The Socket.IO server instance.
     * @throws {ServerError} Will throw an error if the Socket.IO server is not initialized.
     */
    public get io(): SocketIOServer
    {
        if (!this._io)
        {
            throw new ServerError(ServerError.INTERNAL, "Socket.IO server instance not initialized.");
        }

        return this._io;
    }
}

/**
 * Enforces the Singleton pattern.
 * @constructor
 */
function Enforce(): void
{
}
