import { SocketEventHandlerImpl } from "@modules/notification-service/messaging/socket/impl/SocketEventHandlerImpl";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { ISelfOnboardingFirstVisitEvent } from "@modules/notification-service/messaging/socket/io/IEvents";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { Socket } from "socket.io";
import {
    SocketEventHandler
} from "@modules/notification-service/messaging/socket/SocketEventHandler";

jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl");

const mockSocket = {
    emit: jest.fn()
} as unknown as Socket;

describe("SocketEventHandlerImpl", (): void =>
{
    let socketEventHandler: SocketEventHandlerImpl;

    beforeEach((): void =>
    {
        socketEventHandler = SocketEventHandlerImpl.getInstance();
        jest.clearAllMocks();
    });

    it("should enforce singleton pattern", (): void =>
    {
        const instance1: SocketEventHandler = SocketEventHandlerImpl.getInstance();
        const instance2: SocketEventHandler = SocketEventHandlerImpl.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should throw an error if instantiated directly", (): void =>
    {
        expect((): any => Reflect.construct(SocketEventHandlerImpl, [
            (): void =>
            {}
        ])).toThrow("Use SocketEventHandler.getInstance() instead of new.");
    });

    it("should handle SELF_ONBOARDING_FIRST_VISIT event successfully", async (): Promise<void> =>
    {
        const mockCustomer: ICustomer = { id: "123", email: "test@example.com" } as ICustomer;
        (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
            fetchByEmail: jest.fn().mockResolvedValue(mockCustomer)
        });

        const eventData: ISelfOnboardingFirstVisitEvent = { email: "test@example.com" };
        await socketEventHandler.handleSelfOnboardingFirstVisitEvent(eventData, mockSocket);

        expect(mockSocket.emit).toHaveBeenCalledWith(SocketEvents.SELF_ONBOARDING_FIRST_VISIT, {
            success: true,
            customer: mockCustomer
        });
    });

    it("should handle error when fetching customer fails", async (): Promise<void> =>
    {
        (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
            fetchByEmail: jest.fn().mockRejectedValue(new Error("Database error"))
        });

        const eventData: ISelfOnboardingFirstVisitEvent = { email: "fail@example.com" };
        await socketEventHandler.handleSelfOnboardingFirstVisitEvent(eventData, mockSocket);

        expect(mockSocket.emit).toHaveBeenCalledWith(SocketEvents.SELF_ONBOARDING_FIRST_VISIT, {
            success: false,
            message: "Failed to retrieve customer data"
        });
    });
});
