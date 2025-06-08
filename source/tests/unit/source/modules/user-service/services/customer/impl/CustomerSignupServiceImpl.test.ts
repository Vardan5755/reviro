import {CustomerSignupServiceImpl} from '@modules/user-service/services/customer/impl/CustomerSignupServiceImpl';
import {CustomerServiceImpl} from '@modules/user-service/services/customer/impl/CustomerServiceImpl';
import {StripeServiceSignupImpl} from '@modules/payment-service/services/stripe/impl/StripeServiceSignupImpl';
import {TemplateServiceImpl} from '@modules/location-service/services/template/impl/TemplateServiceImpl';
import {CompanyServiceImpl} from '@modules/company-service/services/company/impl/CompanyServiceImpl';
import {LocationServiceImpl} from '@modules/location-service/services/location/impl/LocationServiceImpl';
import {ReviewServiceImpl} from '@modules/review-service/services/impl/ReviewServiceImpl';
import {PostgresManager} from '@config/db/PostgresManager';
import {PasswordUtils} from '@utils/password/PasswordUtils';
import {TransactionUtils} from '@utils/db/TransactionUtils';
import {ValidationError} from '@errors/ValidationError';
import Customer from '@config/db/models/Customer';
import {ICompanyOnboarding, ICustomer, ICustomerOnboarding} from '@modules/user-service/services/io/ICustomer';
import {CustomerSignupService} from "@modules/user-service/services/customer/CustomerSignupService";
import {InstantiationError} from "@errors/InstantiationError";
import {AuthenticationService} from '@modules/auth-service/authorization/verify/jwt/AuthenticationService';
import {RabbitManager} from "@config/rabbit/RabbitManager";
import {createLogger} from "@utils/logger/Log";
import pino from "pino";

jest.mock('@modules/user-service/services/customer/impl/CustomerServiceImpl');
jest.mock('@modules/payment-service/services/stripe/impl/StripeServiceSignupImpl');
jest.mock('@modules/location-service/services/template/impl/TemplateServiceImpl');
jest.mock('@modules/location-service/services/location/impl/LocationServiceImpl');
jest.mock('@modules/company-service/services/company/impl/CompanyServiceImpl');
jest.mock('@modules/review-service/services/impl/ReviewServiceImpl');
jest.mock('@config/db/PostgresManager');
jest.mock('@utils/password/PasswordUtils');
jest.mock('@utils/db/TransactionUtils');
jest.mock('@config/db/models/Customer');

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

describe('CustomerSignupServiceImpl', (): void => {
    const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn()
    };

    const mockCustomerService = {
        create: jest.fn(),
        delete: jest.fn()
    };

    const mockCompanyService = {
        create: jest.fn()
    };

    const mockLocationService = {
        create: jest.fn()
    };

    const mockStripeService = {
        createSignupCheckoutSession: jest.fn()
    };

    const mockTemplateService = {
        fetchByLocationId: jest.fn()
    };

    const mockReviewService = {
        initiateFetchReviewsJob: jest.fn()
    };

    beforeEach(() => {
        jest.clearAllMocks();

        (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue(mockCustomerService);
        (CompanyServiceImpl.getInstance as jest.Mock).mockReturnValue(mockCompanyService);
        (LocationServiceImpl.getInstance as jest.Mock).mockReturnValue(mockLocationService);
        (StripeServiceSignupImpl.getInstance as jest.Mock).mockReturnValue(mockStripeService);
        (TemplateServiceImpl.getInstance as jest.Mock).mockReturnValue(mockTemplateService);
        (ReviewServiceImpl.getInstance as jest.Mock).mockReturnValue(mockReviewService);

        (PostgresManager.getInstance as jest.Mock).mockReturnValue({
            sequelize: {
                transaction: jest.fn().mockResolvedValue(mockTransaction)
            }
        });

        (TransactionUtils.isTransactionCommited as jest.Mock).mockReturnValue(false);

        (PasswordUtils.generatePassword as jest.Mock).mockResolvedValue({
            hashedPassword: 'hashedPass'
        });
    });

    const sampleCustomer = {
        customer_id: 'cust_1',
        email: 'test@example.com',
        phone_number: '123456',
        stripe_account: 'acct_123'
    };

    const sampleCompany = {
        company_id: 'comp_1',
        stripe_customer_id: 'cus_123',
        subscription: {
            price_id: 'price_123',
            periods: []
        }
    };

    const sampleLocation = {
        location_id: 'loc_1'
    };

    const validOnboarding: ICustomerOnboarding = {
        customer: {
            first_name: 'John',
            customer_short_id: "1",
            last_name: 'Doe',
            email: 'test@example.com',
            phone_number: '123456',
            stripe_account: 'acct_123',
            customer_id: '',
            customer_call_date: 0,
            gender: '',
            title: '',
            landline_number: '',
            source_of_client: '',
            responsible_sales_agent: '',
            business_goals: [],
            lead_id: ''
        },
        companies: [
            {
                billing: {
                    billing_id: '',
                    company_id: '',
                    customer_id: '',
                    street: '',
                    city: '',
                    country: '',
                    postcode: ''
                },
                subscription: {
                    price_id: 'price_123', periods: [],
                    duration: 0,
                    trial_duration: 0,
                    start_date: 0,
                    licence_fee: 0,
                    currency: '',
                    social_contribution_fee: '',
                    licence_billing_cycle: ''
                },
                locations: [{
                    same_as_billing: true, startup_box: true, shipping: {},
                    image: '',
                    google_id: '',
                    place_id: '',
                    address: '',
                    name: '',
                    slug: '',
                    heroboard_name: '',
                    is_heroboard_active: false,
                    is_initial_fetch: false
                }],
                name: '',
                image: '',
                website: '',
                size: ''
            }
        ]
    };

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: CustomerSignupService = CustomerSignupServiceImpl.getInstance();
            const instance2: CustomerSignupService = CustomerSignupServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw InstantiationError if instantiated directly", (): void => {
            expect((): CustomerSignupServiceImpl => new CustomerSignupServiceImpl(Enforce, undefined)).toThrow(InstantiationError);
        });
    });

    it('should create customer and return response with stripe key', async (): Promise<void> => {
        (Customer.findOne as jest.Mock).mockResolvedValue(null);
        mockCustomerService.create.mockResolvedValue(sampleCustomer);
        mockCompanyService.create.mockResolvedValue(sampleCompany);
        mockLocationService.create.mockResolvedValue([sampleLocation]);
        mockStripeService.createSignupCheckoutSession.mockResolvedValue({client_secret: 'secret_123'});

        mockTemplateService.fetchByLocationId.mockResolvedValue({});
        mockReviewService.initiateFetchReviewsJob.mockResolvedValue(undefined);

        const result = await CustomerSignupServiceImpl.getInstance().signup(validOnboarding);

        expect(result).toHaveProperty('stripe_key', 'secret_123');
        expect(mockTransaction.commit).toHaveBeenCalled();
    });

    it('should rollback if customer creation fails', async (): Promise<void> => {
        (Customer.findOne as jest.Mock).mockResolvedValue(null);
        mockCustomerService.create.mockRejectedValue(new Error('fail'));

        await expect(CustomerSignupServiceImpl.getInstance().signup(validOnboarding)).rejects.toThrow('fail');
        expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should throw and rollback if company association fails', async (): Promise<void> => {
        (Customer.findOne as jest.Mock).mockResolvedValue(null);
        mockCustomerService.create.mockResolvedValue(sampleCustomer);
        mockCompanyService.create.mockRejectedValue(new Error('company failed'));

        await expect(CustomerSignupServiceImpl.getInstance().signup(validOnboarding)).rejects.toThrow('company failed');
        expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should rollback on unknown error and not call commit if not committed', async (): Promise<void> => {
        (Customer.findOne as jest.Mock).mockResolvedValue(null);
        mockCustomerService.create.mockResolvedValue(sampleCustomer);
        mockCompanyService.create.mockResolvedValue(sampleCompany);
        mockLocationService.create.mockResolvedValue([sampleLocation]);
        mockStripeService.createSignupCheckoutSession.mockRejectedValue(new Error('stripe error'));

        await expect(CustomerSignupServiceImpl.getInstance().signup(validOnboarding)).rejects.toThrow('stripe error');
        expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should throw ValidationError if customer exists and not incomplete', async (): Promise<void> => {
        (Customer.findOne as jest.Mock).mockResolvedValue({onboarding_status: 'ACTIVE', customer_id: 'id1'});

        await expect(CustomerSignupServiceImpl.getInstance().signup(validOnboarding)).rejects.toThrow(ValidationError);
    });

    it('should delete customer if existing customer onboarding is INCOMPLETE', async (): Promise<void> => {
        (Customer.findOne as jest.Mock).mockResolvedValue({
            onboarding_status: 'INCOMPLETE',
            customer_id: 'id1'
        });

        mockCustomerService.delete.mockResolvedValue(undefined);
        mockCustomerService.create.mockResolvedValue(sampleCustomer);
        mockCompanyService.create.mockResolvedValue(sampleCompany);
        mockLocationService.create.mockResolvedValue([sampleLocation]);
        mockStripeService.createSignupCheckoutSession.mockResolvedValue({client_secret: 'secret_123'});
        mockTemplateService.fetchByLocationId.mockResolvedValue({});
        mockReviewService.initiateFetchReviewsJob.mockResolvedValue(undefined);

        const result = await CustomerSignupServiceImpl.getInstance().signup(validOnboarding);
        expect(mockCustomerService.delete).toHaveBeenCalled();
        expect(result).toHaveProperty('stripe_key', 'secret_123');
    });

    it('should publish customer signed event successfully', async () => {
        const customer = {
            customer_id: 'cust_123',
            first_name: 'John',
            last_name: 'Doe',
            email: 'john@example.com',
            password: 'hashedpassword'
        } as ICustomer;

        const mockAccessToken = 'mock_token';

        jest.spyOn(AuthenticationService, 'generateJWT').mockReturnValue(mockAccessToken);
        jest.spyOn(RabbitManager.getInstance(), 'publish').mockResolvedValue(undefined);

        await CustomerSignupServiceImpl.getInstance().publishCustomerSignedEvent(customer);

        expect(AuthenticationService.generateJWT).toHaveBeenCalled();
        expect(logger.info).toHaveBeenCalledWith(expect.any(Object), "Signup customer data");
        expect(RabbitManager.getInstance().publish).toHaveBeenCalled();
    });

    it('should throw ServerError if publish fails', async () => {
        const customer = {
            customer_id: 'cust_123',
            first_name: 'Jane',
            last_name: 'Doe',
            email: 'jane@example.com',
            password: 'securePassword'
        } as ICustomer;

        const mockAccessToken = 'mock_token';

        jest.spyOn(AuthenticationService, 'generateJWT').mockReturnValue(mockAccessToken);
        jest.spyOn(RabbitManager.getInstance(), 'publish').mockRejectedValue(new Error('Rabbit error'));

        await expect(CustomerSignupServiceImpl.getInstance().publishCustomerSignedEvent(customer))
            .rejects
            .toThrow('Failed to publish customer onboarded event: Rabbit error');
    });


    it('should throw error if bulkCreateLocationsWithAssociations fails', async (): Promise<void> => {
        const mockCustomerId = 'cust_test';
        const mockStripeAccount = 'acct_test';
        const transaction = {} as any;

        const companyData: ICompanyOnboarding = {
            billing: {
                billing_id: '',
                company_id: '',
                customer_id: '',
                street: '',
                city: '',
                country: '',
                postcode: ''
            },
            subscription: {
                price_id: 'price_1', periods: [],
                duration: 0,
                trial_duration: 0,
                start_date: 0,
                licence_fee: 0,
                currency: '',
                social_contribution_fee: '',
                licence_billing_cycle: ''
            },
            locations: [],
        } as ICompanyOnboarding;

        const mockCompany = {
            company_id: 'comp_123',
            subscription: {}
        };

        const service: CustomerSignupService = CustomerSignupServiceImpl.getInstance();

        jest.spyOn(CompanyServiceImpl.getInstance(), 'create').mockResolvedValue(mockCompany as any);
        jest.spyOn(service as any, 'bulkCreateLocationsWithAssociations').mockRejectedValue(new Error('location error'));

        await expect((service as any).createAssociations(companyData, mockCustomerId, mockStripeAccount, transaction)).rejects.toThrow('location error');
    });
});

function Enforce(): void {
}
