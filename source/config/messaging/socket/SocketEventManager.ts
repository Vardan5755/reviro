import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { ServiceManager } from "@config/ServiceManager";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { Socket } from "socket.io";

const logger: pino.Logger = createLogger(module);

/**
 * SocketEventManager is responsible for registering and managing Socket.IO event listeners.
 * It ensures all event handling is modular and reusable.
 */
export class SocketEventManager extends ServiceManager
{
    private static instance: SocketEventManager;
    private _io: SocketManager | null = null;

    private constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new Error("Use SocketEventManager.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of the SocketEventManager.
     * @returns The single instance of the SocketEventManager class.
     */
    public static getInstance(): SocketEventManager
    {
        if (!SocketEventManager.instance)
        {
            SocketEventManager.instance = new SocketEventManager(Enforce);
        }

        return SocketEventManager.instance;
    }

    /**
     * Connects the SocketEventManager by initializing the event listeners.
     * This method must be called after the Socket.IO server is initialized.
     *
     */
    public async connect(): Promise<void>
    {
        this._io = SocketManager.getInstance();

        if (!this._io.io)
        {
            logger.error("Socket.IO server is not initialized. Cannot register events.");
            throw new Error("Socket.IO server is not initialized.");
        }

        this._io.io.on("connection", (socket: Socket) =>
        {
            logger.info("Client connected", socket.id);

            this.registerEvents(socket);

            socket.on("disconnect", () =>
            {
                logger.info("Client disconnected", socket.id);
            });
        });

        logger.info("SocketEventManager initialized and listening for events.");
    }

    /**
     * Gracefully stops the SocketEventManager by ensuring all event listeners are removed.
     */
    public async gracefulStop(): Promise<void>
    {
        if (!this._io || !this._io.io)
        {
            logger.warn("SocketEventManager is not initialized.");

            return;
        }

        this._io.io.removeAllListeners();
        logger.info("SocketEventManager stopped successfully.");
    }

    /**
     * Registers all event listeners for a connected socket.
     * This method allows adding multiple events in a structured way.
     *
     * @param socket - The connected socket instance.
     */
    private registerEvents(socket: Socket): void
    {
        this.listenEvent<{
            email: string;
        }>(socket, SocketEvents.SELF_ONBOARDING_FIRST_VISIT, this.handleOnboardingEvent);
    }

    /**
     * Handles the "SELF_ONBOARDING_FIRST_VISIT" event.
     *
     * @param data - The event data containing the customer's email.
     * @param socket - The connected socket instance.
     */
    private async handleOnboardingEvent(data: {
        email: string;
    }, socket: Socket): Promise<void>
    {
        const { email } = data;
        logger.info(`Processing onboarding for: ${email}`);

        try
        {
            const customer: ICustomer = await CustomerServiceImpl.getInstance().fetchByEmail({ email }, false);

            socket.emit(SocketEvents.SELF_ONBOARDING_FIRST_VISIT, {
                success: true,
                customer: customer
            });
        }
        catch (error)
        {
            logger.error(`Failed to fetch customer data for ${email}:`, error);
            socket.emit(SocketEvents.SELF_ONBOARDING_FIRST_VISIT, {
                success: false,
                message: "Failed to retrieve customer data"
            });
        }
    }

    /**
     * Listens for a specific event and executes an async callback function when the event is received.
     *
     * @param socket - The connected socket instance.
     * @param event - The event name to listen for.
     * @param handler - The async callback function to execute when the event is received.
     */
    private listenEvent<T>(socket: Socket, event: string, handler: (data: T, socket: Socket) => Promise<void>): void
    {
        socket.on(event, async (data: T) =>
        {
            logger.info(`Received event: ${event}, Data: ${JSON.stringify(data)}`);

            try
            {
                await handler(data, socket);
            }
            catch (error)
            {
                logger.error(`Error handling event ${event}:`, error);
                socket.emit(`${event}:error`, {
                    success: false,
                    message: "Internal server error"
                });
            }
        });
    }
}

/**
 * Enforces the Singleton pattern.
 * @constructor
 */
function Enforce(): void
{
}
