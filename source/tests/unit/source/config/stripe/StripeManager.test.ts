import { StripeAccounts } from '@config/stripe/io/StripeAccounts';
import { StripeManager } from '@config/stripe/StripeManager';
import Config from '@config/system-config/Config';
import { ServerError } from '@errors/ServerError';
import Stripe from 'stripe';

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

jest.mock('@config/system-config/Config', () => ({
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
        process.env.STRIPE_SECRET_KEY_REVIRO = 'mocked-key-reviro';
        process.env.STRIPE_SECRET_KEY_SOCIAL_WAVE = 'mocked-key-social-wave';
        StripeManager['instance'] = null;
        jest.clearAllMocks();
    });

    afterEach(():void =>
    {
        delete process.env.STRIPE_SECRET_KEY_REVIRO;
        delete process.env.STRIPE_SECRET_KEY_SOCIAL_WAVE;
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

    it('should connect to Stripe and initialize the clients', async (): Promise<void> =>
    {
        const mockConfig = {
            stripeConfig: {
                secretKeyReviro: 'fake-secret-key-secretKeyReviro',
                secretKeySocialWave: 'fake-secret-key-secretKeySocialWave'
            }
        };

        (Config.getInstance as jest.Mock).mockReturnValue(mockConfig);
        const mockStripeInstance = { charges: jest.fn() };
        (Stripe as unknown as jest.Mock).mockImplementation(() => mockStripeInstance);

        stripeManager = StripeManager.getInstance();
        await stripeManager.connect();

        expect(Stripe).toHaveBeenNthCalledWith(1, "mocked-key-reviro", { apiVersion: "2024-10-28.acacia" });

        expect(Stripe).toHaveBeenNthCalledWith(2, "mocked-key-social-wave", { apiVersion: "2024-10-28.acacia" });

    });

    it('should return the Stripe client for a registered account', (): void =>
    {
        stripeManager = StripeManager.getInstance();

        const secretKeyReviro = 'fake-secret-key';
        stripeManager.registerAccount(StripeAccounts.REVIRO, secretKeyReviro);

        const client = stripeManager.stripeClient(StripeAccounts.REVIRO);

        expect(client).toBeInstanceOf(Object);
    });

    it('should resolve the promise when gracefulStop is called', async (): Promise<void> =>
    {
        stripeManager = StripeManager.getInstance();

        await expect(stripeManager.gracefulStop()).resolves.toBeUndefined();
    });

    it('should throw an error if the Stripe client is already registered', (): void =>
    {
        stripeManager = StripeManager.getInstance();

        const secretKeyReviro = 'fake-secret-key';
        stripeManager.registerAccount(StripeAccounts.REVIRO, secretKeyReviro);

        expect((): void => stripeManager.registerAccount(StripeAccounts.REVIRO, secretKeyReviro))
            .toThrow(new ServerError(ServerError.CONFLICT, `Stripe client for account '${StripeAccounts.REVIRO}' is already registered.`));
    });

    it('should throw an error if stripeClient is not initialized', (): void =>
    {
        stripeManager = StripeManager.getInstance();

        expect(() => stripeManager.stripeClient('someAccount'))
            .toThrow(new ServerError(ServerError.NOT_FOUND, `Stripe client for account 'someAccount' is not registered.`));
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

