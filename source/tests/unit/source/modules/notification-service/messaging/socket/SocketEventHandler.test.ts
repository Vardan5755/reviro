import {
    SocketEventHandler
} from "@modules/notification-service/messaging/socket/SocketEventHandler";

const mockHandleSelfOnboardingFirstVisitEvent = jest.fn();

const body = {
    email: "email@example.com",
};

const response = {
    email: "email@example.com",
};

describe("SocketEventHandler", (): void =>
{
    let socketEventHandler: SocketEventHandler;

    beforeEach((): void =>
    {
        socketEventHandler = {
            handleSelfOnboardingFirstVisitEvent: mockHandleSelfOnboardingFirstVisitEvent,
        } as unknown as SocketEventHandler;
    });

    describe("handleSelfOnboardingFirstVisitEvent", (): void =>
    {
        it("should create a location successfully", async (): Promise<void> =>
        {
            mockHandleSelfOnboardingFirstVisitEvent.mockResolvedValue(response);

            const result:void = await socketEventHandler.handleSelfOnboardingFirstVisitEvent(body, undefined);

            expect(result).toEqual(response);
            expect(mockHandleSelfOnboardingFirstVisitEvent).toHaveBeenCalledWith(body, undefined);
            expect(mockHandleSelfOnboardingFirstVisitEvent).toHaveBeenCalledTimes(1);
        });
    });
});
