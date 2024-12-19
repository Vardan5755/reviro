import {
    ConsumerRegistry
} from "@modules/notification-service/messaging/rabbit/ConsumerRegistry";
import {
    NotificationCommandHandler
} from "@modules/notification-service/messaging/rabbit/handlers/NotificationCommandHandler";
import {
    Consumer
} from "@modules/notification-service/messaging/rabbit/io/Consumer";
import { ChannelWrapper } from "amqp-connection-manager";

jest.mock("@modules/notification-service/messaging/rabbit/handlers/NotificationCommandHandler", () => ({
    NotificationCommandHandler: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));

jest.mock("@modules/notification-service/messaging/rabbit/handlers/MetricsCommandHandler", () => ({
    MetricsCommandHandler: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));

jest.mock("@modules/notification-service/messaging/rabbit/handlers/PaymentCommandHandler", () => ({
    PaymentCommandHandler: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));

describe("ConsumerRegistry", (): void =>
{
    let mockChannel: ChannelWrapper;

    beforeEach((): void =>
    {
        mockChannel = {} as ChannelWrapper;
        jest.clearAllMocks();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should instantiate handlers object with the correct handler", (): void =>
    {
        const consumerRegistry: ConsumerRegistry = ConsumerRegistry.getInstance(mockChannel);

        const handler: Consumer = consumerRegistry.getHandler("paymentCommand");

        expect(handler).toEqual({});

        expect(NotificationCommandHandler.getInstance).toHaveBeenCalledTimes(1);
        expect(NotificationCommandHandler.getInstance).toHaveBeenCalledWith(mockChannel);
    });

    it("should return the correct channel", (): void =>
    {
        const consumerRegistry: ConsumerRegistry = ConsumerRegistry.getInstance(mockChannel);

        expect(consumerRegistry.getChannel()).toStrictEqual(mockChannel);
    });

    it("should create and return the singleton instance", (): void =>
    {
        const instance1: ConsumerRegistry = ConsumerRegistry.getInstance(mockChannel);
        const instance2: ConsumerRegistry = ConsumerRegistry.getInstance(mockChannel);

        expect(instance1).toBe(instance2);
    });
});
