import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import {
    ISelfOnboardingFirstVisitEvent
} from "@modules/notification-service/messaging/socket/io/IEvents";
import {
    SocketEventHandler
} from "@modules/notification-service/messaging/socket/SocketEventHandler";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { Socket } from "socket.io";

const logger: pino.Logger = createLogger(module);

export class SocketEventHandlerImpl implements SocketEventHandler
{
    private static instance: SocketEventHandler;

    private constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Use SocketEventHandler.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of the SocketEventHandler.
     * @returns The single instance of the SocketEventHandler class.
     */
    public static getInstance(): SocketEventHandler
    {
        if (!SocketEventHandlerImpl.instance)
        {
            SocketEventHandlerImpl.instance = new SocketEventHandlerImpl(Enforce);
        }

        return SocketEventHandlerImpl.instance;
    }

    /**
     * Handles the "SELF_ONBOARDING_FIRST_VISIT" event.
     *
     * @param data - The event data containing the customer's email.
     * @param socket - The connected socket instance.
     */
    public async handleSelfOnboardingFirstVisitEvent(data: ISelfOnboardingFirstVisitEvent, socket: Socket): Promise<void>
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
}

/**
 * Enforces the Singleton pattern.
 * @constructor
 */
function Enforce(): void
{
}
