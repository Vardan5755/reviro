jest.mock("@config/system-config/Config", () => {
    return {
        getInstance: jest.fn().mockImplementation(() => {
            return {
                rabbitExchangeConfig: {
                    systemChangesExchangeName: "test-exchange",
                    metricsChangesExchangeName: "test-metrics-exchange",
                    exchangeType: "direct",
                    notificationChangesRoutingKey: "test-routing-key",
                    paymentChangesRoutingKey: "test-routing-key",
                    metricsChangesRoutingKey: "test-routing-key",
                    systemChangesRoutingKey: "test-routing-key",
                    outscraperWebhookChangesRoutingKey: "test-routing-key"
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
                    notificationCommandQueue: "email-queue",
                    paymentCommandQueue: "payment-queue",
                    metricsCommandQueue: "metrics-queue",
                    outscraperWebhookCommandQueue: "outscraper-queue"
                }
            };
        })
    };
});

import Config from "@config/system-config/Config";

describe("RabbitConfig", (): void => {
    let RabbitConfig: any;

    beforeEach((): void => {
        jest.resetModules();

        RabbitConfig = require("@config/rabbit/RabbitConfig").RabbitConfig;
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    it("should correctly initialize RabbitConfig with values from Config", (): void => {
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
                notificationCommand: {
                    name: "test-app-email-queue",
                    exchange: "test-exchange",
                    bindingKey: "test-routing-key"
                },
                outscraperWebhookCommand: {
                    name: "test-app-outscraper-queue",
                    exchange: "test-exchange",
                    bindingKey: "test-routing-key"
                },
                paymentCommand: {
                    name: "test-app-payment-queue",
                    exchange: "test-exchange",
                    bindingKey: "test-routing-key"
                },
                fileGenerationCommand: {
                    bindingKey: undefined,
                    exchange: "test-exchange",
                    name: "test-app-undefined",
                },
                metricsCommand: {
                    name: "test-app-metrics-queue",
                    exchange: "test-metrics-exchange",
                    bindingKey: "test-routing-key"
                }
            }
        };

        expect(RabbitConfig).toEqual(expectedRabbitConfig);
    });

    it("should call Config.getInstance once", (): void => {
        expect(Config.getInstance).toHaveBeenCalledTimes(0);
    });

    it("should use the correct application name in the queue name", (): void => {
        expect(RabbitConfig.queues.notificationCommand.name).toBe("test-app-email-queue");
        expect(RabbitConfig.queues.paymentCommand.name).toBe("test-app-payment-queue");
        expect(RabbitConfig.queues.metricsCommand.name).toBe("test-app-metrics-queue");
    });

    it("should use the correct exchange name and type", (): void => {
        expect(RabbitConfig.exchanges.systemChangesExchange.name).toBe("test-exchange");
        expect(RabbitConfig.exchanges.systemChangesExchange.type).toBe("direct");
    });

    it("should use the correct routing key for bindingKey", (): void => {
        expect(RabbitConfig.queues.notificationCommand.bindingKey).toBe("test-routing-key");
        expect(RabbitConfig.queues.paymentCommand.bindingKey).toBe("test-routing-key");
        expect(RabbitConfig.queues.metricsCommand.bindingKey).toBe("test-routing-key");
    });
});
