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
        notificationCommand: {
            name: `${config.rabbitConnectionConfig.options.clientProperties.applicationName}-${config.rabbitQueueConfig.notificationCommandQueue}`,
            bindingKey: config.rabbitExchangeConfig.notificationChangesRoutingKey,
            exchange: config.rabbitExchangeConfig.systemChangesExchangeName
        },
        paymentCommand: {
            name: `${config.rabbitConnectionConfig.options.clientProperties.applicationName}-${config.rabbitQueueConfig.paymentCommandQueue}`,
            bindingKey: config.rabbitExchangeConfig.paymentChangesRoutingKey,
            exchange: config.rabbitExchangeConfig.systemChangesExchangeName
        },
        metricsCommand: {
            name: `${config.rabbitConnectionConfig.options.clientProperties.applicationName}-${config.rabbitQueueConfig.metricsCommandQueue}`,
            bindingKey: config.rabbitExchangeConfig.metricsChangesRoutingKey,
            exchange: config.rabbitExchangeConfig.metricsChangesExchangeName
        },
        outscraperWebhookCommand: {
            name: `${config.rabbitConnectionConfig.options.clientProperties.applicationName}-${config.rabbitQueueConfig.outscraperWebhookCommandQueue}`,
            bindingKey: config.rabbitExchangeConfig.outscraperWebhookChangesRoutingKey,
            exchange: config.rabbitExchangeConfig.systemChangesExchangeName,
            exclusive: false
        },
        fileGenerationCommand: {
            name: `${config.rabbitConnectionConfig.options.clientProperties.applicationName}-${config.rabbitQueueConfig.fileGenerationCommandQueue}`,
            bindingKey: config.rabbitExchangeConfig.fileGenerationChangesRoutingKey,
            exchange: config.rabbitExchangeConfig.systemChangesExchangeName
        }
    }
};
