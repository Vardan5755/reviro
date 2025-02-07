import { RabbitManager } from '@config/rabbit/RabbitManager';
import { InstantiationError } from '@errors/InstantiationError';
import { ServerError } from '@errors/ServerError';
import { ValidationError } from '@errors/ValidationError';
import {
    Actions
} from '@modules/notification-service/messaging/rabbit/io/Actions';
import {
    OutscraperWebhookServiceImpl
} from '@modules/review-service/services/impl/OutscraperWebhookServiceImpl';
import { createLogger } from '@utils/logger/Log';
import pino from 'pino';
import {
    OutscraperWebhookDataValidator
} from 'source/modules/review-service/services/validator/OutscraperWebhookDataValidator';

jest.mock('@config/rabbit/RabbitManager');
jest.mock('@utils/logger/Log', () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

describe('OutscraperWebhookServiceImpl', (): void =>
{
    let service: OutscraperWebhookServiceImpl;
    let publishToQueueMock: jest.Mock;

    beforeEach((): void =>
    {
        publishToQueueMock = jest.fn();
        RabbitManager.getInstance = jest.fn().mockReturnValue({
            publishToQueue: publishToQueueMock
        });

        OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn();

        service = OutscraperWebhookServiceImpl.getInstance();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    it('should throw InstantiationError when trying to instantiate directly', (): void =>
    {
        expect((): OutscraperWebhookServiceImpl => new OutscraperWebhookServiceImpl((): void =>
        {
        })).toThrow(InstantiationError);
    });

    it('should validate webhook data and throw ValidationError if invalid', async (): Promise<void> =>
    {
        const invalidData = {};
        const validationResult = {
            error: { message: 'Validation failed' },
            value: null
        };

        (OutscraperWebhookDataValidator.validateWebhookResponse as jest.Mock).mockReturnValue(validationResult);

        await expect(service.handleWebhook(invalidData)).rejects.toThrow(ValidationError);
    });

    it('should process webhook data successfully and publish to queue', async (): Promise<void> =>
    {
        const validData = { key: 'value' };
        const validationResult = { error: null, value: validData };

        (OutscraperWebhookDataValidator.validateWebhookResponse as jest.Mock).mockReturnValue(validationResult);

        await service.handleWebhook(validData);

        expect(RabbitManager.getInstance().publishToQueue).toHaveBeenCalledWith({
            action: Actions.PROCESS_REVIEWS_WEBHOOK,
            ...validData
        });
        expect(logger.info).toHaveBeenCalledWith('Webhook data processed successfully.');
    });

    it('should throw ServerError if publishing to RabbitMQ fails', async (): Promise<void> =>
    {
        const validData = { key: 'value' };
        const validationResult = { error: null, value: validData };

        (OutscraperWebhookDataValidator.validateWebhookResponse as jest.Mock).mockReturnValue(validationResult);
        publishToQueueMock.mockRejectedValue(new Error('RabbitMQ error'));

        await expect(service.handleWebhook(validData)).rejects.toThrow(ServerError);
        expect(logger.error).toHaveBeenCalledWith('Failed to process webhook data: RabbitMQ error');
    });
});
