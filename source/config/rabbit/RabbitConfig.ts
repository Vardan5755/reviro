import Config from "@config/system-config/Config";

const config: Config = Config.getInstance();

export const RabbitConfig = {
    exchanges: {
        systemChangesExchange: {
            name: config.rabbitExchangeConfig.systemChangesExchangeName,
            type: config.rabbitExchangeConfig.exchangeType
        },
        metricsChangesExchange: {
            name: config.rabbitExchangeConfig.metricsChangesExchangeName,
            type: config.rabbitExchangeConfig.exchangeType
        }
    },
    queues: {
        paymentCommandQueue: {
            name: `${config.rabbitConnectionConfig.options.clientProperties.applicationName}-${config.rabbitQueueConfig.paymentCommandQueue}`,
            bindingKey: config.rabbitExchangeConfig.paymentChangesRoutingKey,
            exchange: config.rabbitExchangeConfig.systemChangesExchangeName
        },
        metricsCommandQueue: {
            name: `${config.rabbitConnectionConfig.options.clientProperties.applicationName}-${config.rabbitQueueConfig.metricsCommandQueue}`,
            bindingKey: config.rabbitExchangeConfig.metricsChangesRoutingKey,
            exchange: config.rabbitExchangeConfig.metricsChangesExchangeName
        }
    }
};
