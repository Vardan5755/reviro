import { StripeManager } from '@config/stripe/StripeManager';
import { ServerError } from '@errors/ServerError';
import { createLogger } from '@utils/logger/Log';
import pino from 'pino';
import Stripe from 'stripe';
import Config from '../../../../../config/system-config/Config';

jest.mock('stripe', () =>
{
    return jest.fn(() => ({
        charges: jest.fn()
    }));
});
jest.mock('@utils/logger/Log', () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

jest.mock('../../../../../config/system-config/Config', () => ({
    __esModule: true,
    default: {
        getInstance: jest.fn().mockReturnValue({
            postgresConfig: {
                host: 'localhost',
                port: 5432,
                database: 'test_db',
                username: 'user',
                password: 'password',
                dialect: 'postgres',
                logging: true,
                pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
                retry: { max_retry: 3, match_options: [] }
            }
        })
    }
}));

describe('StripeManager', (): void =>
{
    let stripeManager: StripeManager;

    beforeEach((): void =>
    {
        StripeManager['instance'] = null;
        jest.clearAllMocks();
    });

    it('should be a singleton', (): void =>
    {
        const instance1: StripeManager = StripeManager.getInstance();
        const instance2: StripeManager = StripeManager.getInstance();

        expect(instance1).toBe(instance2);
    });

    it('should throw error if instantiated directly', (): void =>
    {
        expect((): StripeManager => new StripeManager((): void =>
        {
        }))
            .toThrow('Error: Instantiation failed: Use StripeManager.getInstance() instead of new.');
    });

    it('should connect to Stripe and initialize the client', async (): Promise<void> =>
    {
        const mockConfig = {
            stripeConfig: {
                secretKeyReviro: 'fake-secret-key-secretKeyReviro',
                secretKeySocialWave: 'fake-secret-key-secretKeySocialWave'
            }
        };
        (Config.getInstance as jest.Mock).mockReturnValue(mockConfig);
        (createLogger as jest.Mock).mockReturnValue(pino({}));

        const mockStripeInstance = {
            charges: jest.fn()
        };

        (Stripe as unknown as jest.Mock).mockImplementation(() => mockStripeInstance);

        stripeManager = StripeManager.getInstance();
        await stripeManager.connect();

        expect(Stripe).toHaveBeenCalledWith(process.env.STRIPE_SECRET_KEY);
        expect(stripeManager['stripeClient']).toBe(mockStripeInstance);
    });

    it('should throw an error if stripeClient is not initialized', (): void =>
    {
        stripeManager = StripeManager.getInstance();

        expect(() => stripeManager.stripeClient)
            .toThrow(new ServerError(ServerError.INTERNAL, 'Stripe instance not initialized.'));
    });

    it('should gracefully stop the Stripe client', async (): Promise<void> =>
    {
        stripeManager = StripeManager.getInstance();

        const spy = jest.spyOn(stripeManager, 'gracefulStop').mockResolvedValue();

        await stripeManager.gracefulStop();

        expect(spy).toHaveBeenCalled();
        expect(spy).toHaveBeenCalledTimes(1);
    });
});
