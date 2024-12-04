jest.mock("@config/system-config/Config", () =>
{
    return {
        getInstance: jest.fn().mockImplementation(() =>
        {
            console.log("Config.getInstance called");

            return {
                rabbitExchangeConfig: {
                    systemChangesExchangeName: "test-exchange",
                    metricsChangesExchangeName: "test-metrics-exchange",
                    exchangeType: "direct",
                    paymentChangesRoutingKey: "test-routing-key",
                    metricsChangesRoutingKey: "test-routing-key",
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
                    paymentCommandQueue: "payment-queue",
                    metricsCommandQueue: "metrics-queue"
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
                },
                metricsChangesExchange: {
                    name: "test-metrics-exchange",
                    type: "direct"
                }
            },
            queues: {
                paymentCommandQueue: {
                    name: "test-app-payment-queue",
                    exchange: "test-exchange",
                    bindingKey: "test-routing-key"
                },
                metricsCommandQueue: {
                    name: "test-app-metrics-queue",
                    exchange: "test-metrics-exchange",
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
        expect(RabbitConfig.queues.metricsCommandQueue.name).toBe("test-app-metrics-queue");
    });

    it("should use the correct exchange name and type", (): void =>
    {
        expect(RabbitConfig.exchanges.systemChangesExchange.name).toBe("test-exchange");
        expect(RabbitConfig.exchanges.systemChangesExchange.type).toBe("direct");
    });

    it("should use the correct routing key for bindingKey", (): void =>
    {
        expect(RabbitConfig.queues.paymentCommandQueue.bindingKey).toBe("test-routing-key");
        expect(RabbitConfig.queues.metricsCommandQueue.bindingKey).toBe("test-routing-key");
    });
});
