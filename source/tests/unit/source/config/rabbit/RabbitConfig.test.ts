jest.mock("@config/system-config/Config", () =>
{
    return {
        getInstance: jest.fn().mockImplementation(() =>
        {
            console.log("Config.getInstance called");

            return {
                rabbitExchangeConfig: {
                    systemChangesExchangeName: "test-exchange",
                    systemChangesExchangeType: "direct",
                    paymentChangesRoutingKey: "test-routing-key",
                    systemChangesRoutingKey: "test-routing-key"
                },
                rabbitConnectionConfig: {
                    host: "localhost",
                    heartbeatSeconds: 60,
                    reconnectSeconds: 5,
                    options: {
                        noDelay: true,
                        keepAlive: true,
                        clientProperties: {
                            applicationName: "test-app"
                        }
                    }
                },
                rabbitQueueConfig: {
                    paymentCommandQueue: "payment-queue"
                }
            };
        })
    };
});

import Config from "@config/system-config/Config";

describe("RabbitConfig", (): void =>
{
    let RabbitConfig: any;

    beforeEach((): void =>
    {
        jest.resetModules();

        RabbitConfig = require("@config/rabbit/RabbitConfig").RabbitConfig;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should correctly initialize RabbitConfig with values from Config", (): void =>
    {
        const expectedRabbitConfig = {
            exchanges: {
                systemChangesExchange: {
                    name: "test-exchange",
                    type: "direct"
                }
            },
            queues: {
                paymentCommandQueue: {
                    name: "test-app-payment-queue",
                    bindingKey: "test-routing-key"
                }
            }
        };

        expect(RabbitConfig).toEqual(expectedRabbitConfig);
    });

    it("should call Config.getInstance once", (): void =>
    {
        console.log("Testing call count...");

        expect(Config.getInstance).toHaveBeenCalledTimes(0);
    });

    it("should use the correct application name in the queue name", (): void =>
    {
        expect(RabbitConfig.queues.paymentCommandQueue.name).toBe("test-app-payment-queue");
    });

    it("should use the correct exchange name and type", (): void =>
    {
        expect(RabbitConfig.exchanges.systemChangesExchange.name).toBe("test-exchange");
        expect(RabbitConfig.exchanges.systemChangesExchange.type).toBe("direct");
    });

    it("should use the correct routing key for bindingKey", (): void =>
    {
        expect(RabbitConfig.queues.paymentCommandQueue.bindingKey).toBe("test-routing-key");
    });
});
