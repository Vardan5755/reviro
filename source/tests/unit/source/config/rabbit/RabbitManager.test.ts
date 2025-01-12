import { RabbitManager } from '@config/rabbit/RabbitManager';
import Config from '@config/system-config/Config';
import {
    ConsumerRegistry
} from '@modules/notification-service/messaging/rabbit/ConsumerRegistry';
import { createLogger } from '@utils/logger/Log';
import AmqpConnectionBuilder, {
    AmqpConnectionManager,
    ChannelWrapper
} from 'amqp-connection-manager';
import dotenv from 'dotenv';

jest.mock('@modules/notification-service/messaging/rabbit/ConsumerRegistry');

jest.mock('amqp-connection-manager', () => ({
    AmqpConnectionManager: {
        connect: jest.fn().mockReturnValue({
            on: jest.fn(),
            createChannel: jest.fn().mockReturnValue({
                assertExchange: jest.fn(),
                assertQueue: jest.fn(),
                bindQueue: jest.fn(),
                consume: jest.fn()
            }),
            removeListener: jest.fn()
        })
    }
}) as any);

jest.mock('@utils/logger/Log', () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

jest.mock('@config/system-config/Config', () => ({
    getInstance: jest.fn().mockReturnValue({
        rabbitConnectionConfig: {
            host: 'localhost',
            heartbeatSeconds: 60,
            reconnectSeconds: 30,
            options: {
                clientProperties: {
                    applicationName: 'TestApplicationName'
                }
            }
        },
        rabbitExchangeConfig: {
            systemChangesExchangeName: 'systemChangesExchange',
            metricsChangesExchangeName: 'metricsChangesExchangeName',
            exchangeType: 'topic',
            notificationChangesRoutingKey: 'notificationChangesRoutingKey',
            paymentChangesRoutingKey: 'paymentChangesRoutingKey',
            metricsChangesRoutingKey: 'metricChangesRoutingKey',
            outscraperWebhookChangesRoutingKey: 'outscraperWebhookChangesRoutingKey'
        },
        rabbitQueueConfig: {
            notificationCommand: 'notificationCommand',
            paymentCommand: 'paymentCommand',
            metricsCommand: 'metricsCommand'
        }
    })
}));

dotenv.config();

describe('RabbitManager', (): void =>
{
    let rabbitManager: RabbitManager;
    let mockAmqpConnectionManager: jest.Mocked<AmqpConnectionManager>;
    let mockChannelWrapper: jest.Mocked<ChannelWrapper>;
    let mockConsumerRegistry: jest.Mocked<ConsumerRegistry>;

    beforeEach((): void =>
    {
        mockAmqpConnectionManager = {
            createChannel: jest.fn().mockReturnValue(mockChannelWrapper),
            on: jest.fn(),
            close: jest.fn()
        } as unknown as jest.Mocked<AmqpConnectionManager>;

        mockChannelWrapper = {
            close: jest.fn(),
            publish: jest.fn()
        } as unknown as jest.Mocked<ChannelWrapper>;

        mockConsumerRegistry = {
            getHandler: jest.fn(),
            getChannel: jest.fn().mockReturnValue(mockChannelWrapper)
        } as unknown as jest.Mocked<ConsumerRegistry>;

        const configInstance: Config = Config.getInstance();
        rabbitManager = RabbitManager.getInstance();
        (rabbitManager as any)._amqpConnectionManager = mockAmqpConnectionManager;
        (rabbitManager as any)._amqpChannelWrapper = mockChannelWrapper;
        (rabbitManager as any).consumerRegistry = mockConsumerRegistry;
        (rabbitManager as any).config = configInstance;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe('onAMQPDisconnectHandler', (): void =>
    {
        it('should log error on disconnection if not shutdown', (): void =>
        {
            const error = new Error('Connection lost');

            const logSpy = jest.spyOn(createLogger(module), 'error');

            rabbitManager['onAMQPDisconnectHandler']({ err: error });

            expect(logSpy).toHaveBeenCalledWith(`Disconnected from RabbitMQ: ${error.message}`);
        });

        it('should not log error if shutdown', (): void =>
        {
            (rabbitManager as any)._isShutdown = true;
            const error = new Error('Connection lost');
            const logSpy = jest.spyOn(createLogger(module), 'error');

            rabbitManager['onAMQPDisconnectHandler']({ err: error });

            expect(logSpy).not.toHaveBeenCalled();
        });
    });

    describe('connect', (): void =>
    {
        it('should initialize the AMQP connection manager and channel', async (): Promise<void> =>
        {
            const mockOn = jest.fn();
            const mockCreateChannel = jest.fn().mockReturnValue({
                assertExchange: jest.fn(),
                assertQueue: jest.fn(),
                bindQueue: jest.fn(),
                consume: jest.fn()
            });

            const mockAmqpConnectionManager = {
                on: mockOn,
                createChannel: mockCreateChannel,
                removeListener: jest.fn()
            };

            ConsumerRegistry.getInstance = jest.fn().mockReturnValue({
                getHandler: jest.fn(),
                getChannel: jest.fn()
            });

            AmqpConnectionBuilder.connect = jest.fn().mockReturnValue(mockAmqpConnectionManager);

            await rabbitManager.connect();

            expect(mockOn).toHaveBeenCalledWith('connect', expect.any(Function));

            const connectHandler: any = mockOn.mock.calls.find(call => call[0] === 'connect')?.[1];
            expect(connectHandler).toBeDefined();

            if (connectHandler)
            {
                await connectHandler();
            }

            expect(mockCreateChannel).toHaveBeenCalledTimes(1);

            const mockChannel: any = mockCreateChannel.mock.results[0].value;
            expect(mockChannel.assertExchange).toHaveBeenCalledTimes(0);
        });
    });

    describe('gracefulStop', (): void =>
    {
        it('should close the channel and connection', async (): Promise<void> =>
        {
            await rabbitManager.gracefulStop();

            expect(mockChannelWrapper.close).toHaveBeenCalled();
            expect(mockAmqpConnectionManager.close).toHaveBeenCalled();
        });

        it('should set _isShutdown flag to true', async (): Promise<void> =>
        {
            await rabbitManager.gracefulStop();

            expect((rabbitManager as any)._isShutdown).toBe(true);
        });
    });

    describe('publish', (): void =>
    {
        it('should publish message to the given exchange and routing key', async (): Promise<void> =>
        {
            const data = { message: 'test' };
            await rabbitManager.publish(data);

            expect(mockChannelWrapper.publish).toHaveBeenCalledWith(
                'systemChangesExchange',
                'paymentChangesRoutingKey',
                data,
                { persistent: true, headers: { 'x-delay': 5000 } }
            );
        });
    });

    describe('onAMQPConnectFailedHandler', (): void =>
    {
        it('should log error on connection failure', (): void =>
        {
            const error = new Error('Failed to connect');
            const logSpy = jest.spyOn(createLogger(module), 'error');

            rabbitManager['onAMQPConnectFailedHandler']({ err: error });

            expect(logSpy).toHaveBeenCalledWith(`Connection to RabbitMQ failed: ${error.message}`);
        });
    });
});
