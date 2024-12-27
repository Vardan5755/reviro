import { ConsumerRegistry } from "@modules/notification-service/messaging/rabbit/ConsumerRegistry";
import { ChannelWrapper } from "amqp-connection-manager";
import { PaymentCommandHandler } from "@modules/notification-service/messaging/rabbit/handlers/PaymentCommandHandler";
import {
    NotificationCommandHandler
} from "@modules/notification-service/messaging/rabbit/handlers/NotificationCommandHandler";
import { MetricsCommandHandler } from "@modules/notification-service/messaging/rabbit/handlers/MetricsCommandHandler";
import { Consumer } from "@modules/notification-service/messaging/rabbit/io/Consumer";

jest.mock("@modules/notification-service/messaging/rabbit/handlers/PaymentCommandHandler");
jest.mock("@modules/notification-service/messaging/rabbit/handlers/NotificationCommandHandler");
jest.mock("@modules/notification-service/messaging/rabbit/handlers/MetricsCommandHandler");

describe("ConsumerRegistry", (): void =>
{
    let channel: ChannelWrapper;
    let consumerRegistry: ConsumerRegistry;

    beforeEach((): void =>
    {
        channel = {} as unknown as ChannelWrapper;

        (PaymentCommandHandler.getInstance as jest.Mock).mockReturnValue({} as any);
        (NotificationCommandHandler.getInstance as jest.Mock).mockReturnValue({} as any);
        (MetricsCommandHandler.getInstance as jest.Mock).mockReturnValue({} as any);

        consumerRegistry = ConsumerRegistry.getInstance(channel);
    });

    it("should return the channel", (): void =>
    {
        const result: ChannelWrapper = consumerRegistry.getChannel();
        expect(result).toBe(channel);
    });

    it("should return the singleton instance", (): void =>
    {
        const instance: ConsumerRegistry = ConsumerRegistry.getInstance(channel);
        expect(instance).toBe(consumerRegistry);
    });

    it("should create handlers correctly for paymentCommand, notificationCommand, and metricsCommand", (): void =>
    {
        expect(PaymentCommandHandler.getInstance).toHaveBeenCalledWith(channel);
        expect(NotificationCommandHandler.getInstance).toHaveBeenCalledWith(channel);
        expect(MetricsCommandHandler.getInstance).toHaveBeenCalledWith(channel);
    });

    it("should return the correct handler for paymentCommand", (): void =>
    {
        const handler: Consumer = consumerRegistry.getHandler("paymentCommand");
        expect(handler).toEqual({});
    });

    it("should return the correct handler for notificationCommand", (): void =>
    {
        const handler: Consumer = consumerRegistry.getHandler("notificationCommand");
        expect(handler).toEqual({});
    });

    it("should return the correct handler for metricsCommand", (): void =>
    {
        const handler: Consumer = consumerRegistry.getHandler("metricsCommand");
        expect(handler).toEqual({});
    });
});
