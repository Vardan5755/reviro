import { Socket } from "socket.io";

export interface SocketEventHandler
{
    handleSelfOnboardingFirstVisitEvent(data: {
        email: string;
    }, socket: Socket): Promise<void>;
}
