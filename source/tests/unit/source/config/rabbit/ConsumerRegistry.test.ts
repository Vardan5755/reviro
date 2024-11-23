import { ConsumerRegistry } from "@config/rabbit/ConsumerRegistry";
import { ChannelWrapper } from "amqp-connection-manager";
import { PaymentCommandHandler } from "@config/rabbit/handlers/PaymentCommandHandler";
import { Consumer } from "@config/rabbit/io/Consumer";

jest.mock("@config/rabbit/handlers/PaymentCommandHandler", () => ({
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

        const handler: Consumer = consumerRegistry.getHandler("paymentCommandQueue");

        expect(handler).toEqual({});

        expect(PaymentCommandHandler.getInstance).toHaveBeenCalledTimes(1);
        expect(PaymentCommandHandler.getInstance).toHaveBeenCalledWith(mockChannel);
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
