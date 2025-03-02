import { IById } from "@common/io/ICustomService";
import { StripeService } from "@modules/payment-service/services/stripe/StripeService";
import { IStripeEntity } from "@modules/payment-service/services/stripe/io/IStripe";
import { FindOptions } from "sequelize";

const mockCreateStripeCustomer = jest.fn();
const mockCreateStripeCustomers = jest.fn();
const mockCreateOrUpdateCompanySubscription = jest.fn();
const mockCreateCompanySubscription = jest.fn();
const mockAdjustLocationsMidSubscription = jest.fn();
const mockCancelStripeSubscription = jest.fn();
const mockCreateStripeProduct = jest.fn();
const mockGetStripeCustomer = jest.fn();
const mockGetPrices = jest.fn();
const mockGetPrice = jest.fn();
const mockAddPaymentMethod = jest.fn();
const mockFetchInvoices = jest.fn();

const stripe: IStripeEntity = {
    id:"123"
};

const createPayment = {
    company_id:"123",
    customer_id:"123",
    name:"name",
    first_name: "first_name",
    last_name: "last_name",
    phone: "phone",
    email: "email",
    stripe_account: "stripe_account",
    locationsCount:123,
    subscription:{
        duration:12,
        trial_duration:12,
        start_date:12312312312312312,
        licence_fee:12,
        price_id:"id",
        currency:"usd",
        social_contribution_fee:"123",
        licence_billing_cycle:"2"
    },
    billing:{
        billing_id:"123",
        company_id:"123",
        customer_id:"123",
        street:"street",
        city:"city",
        country:"country",
        postcode:"postcode"
    }
};

describe("StripeService", (): void =>
{
    let stripeService: StripeService;
    let result;
    const body: Partial<IStripeEntity> = {
        id:"123"
    };
    const options: FindOptions = {};

    beforeEach((): void =>
    {
        stripeService = {
            createStripeCustomer: mockCreateStripeCustomer,
            createStripeCustomers: mockCreateStripeCustomers,
            createOrUpdateCompanySubscription: mockCreateOrUpdateCompanySubscription,
            createCompanySubscription: mockCreateCompanySubscription,
            adjustLocationsMidSubscription:mockAdjustLocationsMidSubscription,
            cancelStripeSubscription:mockCancelStripeSubscription,
            createStripeProduct:mockCreateStripeProduct,
            getStripeCustomer:mockGetStripeCustomer,
            getPrices:mockGetPrices,
            getPrice:mockGetPrice,
            addPaymentMethod:mockAddPaymentMethod,
            fetchInvoices:mockFetchInvoices
        } as unknown as StripeService;
    });

    describe("createStripeCustomer", (): void =>
    {
        it("should create stripe customer", async (): Promise<void> =>
        {
            mockCreateStripeCustomer.mockResolvedValue(stripe);

            result = await stripeService.createStripeCustomer(body);

            expect(result).toEqual(stripe);
            expect(mockCreateStripeCustomer).toHaveBeenCalledWith(stripe);
            expect(mockCreateStripeCustomer).toHaveBeenCalledTimes(1);
        });
    });

    describe("createStripeCustomers", (): void =>
    {
        it("should create Stripe Customers", async (): Promise<void> =>
        {
            mockCreateStripeCustomers.mockResolvedValue(stripe);

            result = await stripeService.createStripeCustomers(body);

            expect(result).toEqual(stripe);
            expect(mockCreateStripeCustomers).toHaveBeenCalled();
            expect(mockCreateStripeCustomers).toHaveBeenCalledTimes(1);
        });
    });

    describe("createOrUpdateCompanySubscription", (): void =>
    {
        it("should create or update company subscription", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };

            mockCreateOrUpdateCompanySubscription.mockResolvedValue(stripe);

            result = await stripeService.createOrUpdateCompanySubscription(params);

            expect(result).toEqual(stripe);
            expect(mockCreateOrUpdateCompanySubscription).toHaveBeenCalled();
            expect(mockCreateOrUpdateCompanySubscription).toHaveBeenCalledTimes(1);
        });
    });

    describe("createCompanySubscription", (): void =>
    {
        it("should create company subscription", async (): Promise<void> =>
        {
            mockCreateCompanySubscription.mockResolvedValue(stripe);

            result = await stripeService.createCompanySubscription(createPayment);

            expect(result).toEqual(stripe);
            expect(mockCreateCompanySubscription).toHaveBeenCalled();
            expect(mockCreateCompanySubscription).toHaveBeenCalledTimes(1);
        });
    });

    describe("adjustLocationsMidSubscription", (): void =>
    {
        it("should adjust location", async (): Promise<void> =>
        {
            mockAdjustLocationsMidSubscription.mockResolvedValue(stripe);

            result = await stripeService.adjustLocationsMidSubscription(body.id);

            expect(result).toEqual(stripe);
            expect(mockAdjustLocationsMidSubscription).toHaveBeenCalled();
            expect(mockAdjustLocationsMidSubscription).toHaveBeenCalledTimes(1);
        });
    });

    describe("cancelStripeSubscription", (): void =>
    {
        it("should cancel stripe subscription by id ", async (): Promise<void> =>
        {
            mockCancelStripeSubscription.mockResolvedValue(stripe);

            result = await stripeService.cancelStripeSubscription(body.id);

            expect(result).toEqual(stripe);
            expect(mockCancelStripeSubscription).toHaveBeenCalled();
            expect(mockCancelStripeSubscription).toHaveBeenCalledTimes(1);
        });
    });

    describe("createStripeProduct", (): void =>
    {
        it("should cancel stripe subscription by id ", async (): Promise<void> =>
        {
            mockCreateStripeProduct.mockResolvedValue(stripe);

            result = await stripeService.createStripeProduct(body.id);

            expect(result).toEqual(stripe);
            expect(mockCreateStripeProduct).toHaveBeenCalled();
            expect(mockCreateStripeProduct).toHaveBeenCalledTimes(1);
        });
    });

    describe("getStripeCustomer", (): void =>
    {
        it("should cancel stripe subscription by id ", async (): Promise<void> =>
        {
            mockGetStripeCustomer.mockResolvedValue(stripe);

            result = await stripeService.getStripeCustomer(body.id);

            expect(result).toEqual(stripe);
            expect(mockGetStripeCustomer).toHaveBeenCalled();
            expect(mockGetStripeCustomer).toHaveBeenCalledTimes(1);
        });
    });

    describe("getPrices", (): void =>
    {
        it("should cancel stripe subscription by id ", async (): Promise<void> =>
        {
            mockGetPrices.mockResolvedValue(stripe);

            result = await stripeService.getPrices(body.id);

            expect(result).toEqual(stripe);
            expect(mockGetPrices).toHaveBeenCalled();
            expect(mockGetPrices).toHaveBeenCalledTimes(1);
        });
    });

    describe("getPrice", (): void =>
    {
        it("should cancel stripe subscription by id ", async (): Promise<void> =>
        {
            mockGetPrice.mockResolvedValue(stripe);

            result = await stripeService.getPrice(body.id);

            expect(result).toEqual(stripe);
            expect(mockGetPrice).toHaveBeenCalled();
            expect(mockGetPrice).toHaveBeenCalledTimes(1);
        });
    });

    describe("addPaymentMethod", (): void =>
    {
        it("should cancel stripe subscription by id ", async (): Promise<void> =>
        {
            mockAddPaymentMethod.mockResolvedValue(stripe);

            result = await stripeService.addPaymentMethod(body.id);

            expect(result).toEqual(stripe);
            expect(mockAddPaymentMethod).toHaveBeenCalled();
            expect(mockAddPaymentMethod).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchInvoices", (): void =>
    {
        it("should cancel stripe subscription by id ", async (): Promise<void> =>
        {
            mockFetchInvoices.mockResolvedValue(stripe);

            result = await stripeService.fetchInvoices(body, options);

            expect(result).toEqual(stripe);
            expect(mockFetchInvoices).toHaveBeenCalled();
            expect(mockFetchInvoices).toHaveBeenCalledTimes(1);
        });
    });
});
