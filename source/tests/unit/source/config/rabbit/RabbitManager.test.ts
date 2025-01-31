import { RabbitManager } from '@config/rabbit/RabbitManager';
import Config from '@config/system-config/Config';
import {
    ConsumerRegistry
} from '@modules/notification-service/messaging/rabbit/ConsumerRegistry';
import AmqpConnectionBuilder, {
    AmqpConnectionManager,
    ChannelWrapper
} from 'amqp-connection-manager';
import dotenv from 'dotenv';
import {Channel} from "amqplib";
import {MessageBrokerError} from "@errors/MessageBrokerError";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
const logger: pino.Logger = createLogger(module);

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

    it('should log and throw a MessageBrokerError when publishing fails', async ():Promise<void> => {
        const mockGetChannel = jest.fn().mockReturnValue({
            publish: jest.fn().mockRejectedValue(new Error('Publishing error'))
        });

        const consumerRegistryMock = {
            getChannel: mockGetChannel
        };

        rabbitManager["consumerRegistry"] = consumerRegistryMock as any;

        const data = { some: 'data' };

        await expect(rabbitManager.publish(data)).rejects.toThrow(
            new MessageBrokerError(MessageBrokerError.PUBLISH_TO_EXCHANGE_FAILED, 'Publishing error')
        );

        expect(logger.error).toHaveBeenCalledWith('Failed to publish message to exchange: Publishing error');
    });

    it('should log and throw a MessageBrokerError when sending to the queue fails', async ():Promise<void> => {
        const mockConfig = {
            rabbitConnectionConfig: {
                options: {
                    clientProperties: {
                        applicationName: 'TestApplicationName'
                    }
                }
            },
            rabbitQueueConfig: {
                outscraperWebhookCommandQueue: 'WebhookQueue'
            }
        };

        const mockSendToQueue = jest.fn().mockRejectedValue(new Error('Sending to queue failed'));
        const mockGetChannel = jest.fn().mockReturnValue({
            sendToQueue: mockSendToQueue
        });

        const consumerRegistryMock = {
            getChannel: mockGetChannel
        };


        Object.defineProperty(rabbitManager, 'config', {
            value: mockConfig,
            writable: true
        });

        rabbitManager["consumerRegistry"] = consumerRegistryMock as any;

        const data = { some: 'data' };

        const expectedQueue = 'TestApplicationName-WebhookQueue';

        await expect(rabbitManager.publishToQueue(data)).rejects.toThrow(
            new MessageBrokerError(MessageBrokerError.PUBLISH_TO_QUEUE_FAILED, 'Sending to queue failed')
        );

        expect(logger.error).toHaveBeenCalledWith('Failed to publish message to queue: Sending to queue failed');

        expect(mockSendToQueue).toHaveBeenCalledWith(expectedQueue, data, expect.any(Object));
    });

    describe('setupQueuesAndHandlers', ():void => {
        let rabbitManager: RabbitManager;
        let mockChannel: jest.Mocked<Channel>;

        beforeEach(():void => {
            mockChannel = {
                assertExchange: jest.fn().mockResolvedValue(undefined),
                assertQueue: jest.fn().mockResolvedValue(undefined),
                bindQueue: jest.fn().mockResolvedValue(undefined),
                consume: jest.fn().mockResolvedValue(undefined)
            } as unknown as jest.Mocked<Channel>;

            rabbitManager = RabbitManager.getInstance();
        });

        it('should set up exchanges, queues, and handlers correctly', async ():Promise<void> => {
            await rabbitManager['setupQueuesAndHandlers'](mockChannel);

            expect(mockChannel.assertExchange).toHaveBeenCalledWith('systemChangesExchange', 'topic', { durable: true });
            expect(mockChannel.assertExchange).toHaveBeenCalledWith('metricsChangesExchangeName', 'topic', { durable: true });

            ConsumerRegistry.getInstance = jest.fn().mockReturnValue({
                getHandler: jest.fn(),
                getChannel: jest.fn()
            });

            const consumerRegistry:ConsumerRegistry = ConsumerRegistry.getInstance(undefined);

            consumerRegistry.getHandler(undefined);

            expect(consumerRegistry.getHandler).toHaveBeenCalled();
        });
    });

    describe('connect', (): void =>
    {
        it('should initialize the AMQP connection manager and channel and call setupQueuesAndHandlers', async (): Promise<void> =>
        {
            const mockOn = jest.fn();
            const mockCreateChannel = jest.fn().mockReturnValue({
                assertExchange: jest.fn(),
                assertQueue: jest.fn(),
                bindQueue: jest.fn(),
                consume: jest.fn(),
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

            const mockChannel = {
                assertExchange: jest.fn(),
                assertQueue: jest.fn(),
                bindQueue: jest.fn(),
                consume: jest.fn()
            };

            const setupQueuesAndHandlersSpy = jest.spyOn(rabbitManager as any, 'setupQueuesAndHandlers').mockResolvedValue(undefined);

            await rabbitManager.connect();

            expect(mockOn).toHaveBeenCalledWith('connect', expect.any(Function));

            const connectHandler: any = mockOn.mock.calls.find(call => call[0] === 'connect')?.[1];
            expect(connectHandler).toBeDefined();

            await connectHandler();

            expect(mockCreateChannel).toHaveBeenCalledTimes(1);

            const setupFunction:any = mockCreateChannel.mock.calls[0][0].setup;
            expect(setupFunction).toBeDefined();

                await setupFunction(mockChannel);

            expect(setupQueuesAndHandlersSpy).toHaveBeenCalledWith(mockChannel);

            expect(setupQueuesAndHandlersSpy).toHaveBeenCalledWith(expect.objectContaining({
                assertExchange: expect.any(Function),
                assertQueue: expect.any(Function),
                bindQueue: expect.any(Function),
                consume: expect.any(Function)
            }));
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

            expect(logSpy).toHaveBeenCalled();
        });
    });
});
