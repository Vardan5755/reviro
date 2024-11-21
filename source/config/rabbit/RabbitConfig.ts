import Config from "@config/system-config/Config";

const config: Config = Config.getInstance();

export const RabbitConfig = {
    exchanges: {
        systemChangesExchange: {
            name: config.rabbitExchangeConfig.systemChangesExchangeName,
            type: config.rabbitExchangeConfig.systemChangesExchangeType
        }
    },
    queues: {
        paymentCommandQueue: {
            name: `${config.rabbitConnectionConfig.options.clientProperties.applicationName}-${config.rabbitQueueConfig.paymentCommandQueue}`,
            bindingKey: config.rabbitExchangeConfig.paymentChangesRoutingKey
        }
    }
};
