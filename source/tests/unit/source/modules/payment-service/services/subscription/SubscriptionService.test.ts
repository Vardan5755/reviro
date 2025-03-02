import { IById } from "@common/io/ICustomService";
import { SubscriptionService } from "@modules/payment-service/services/subscription/SubscriptionService";
import { ISubscription } from "@modules/payment-service/services/io/ISubscription";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

const subscription: ISubscription = {
    subscription_id: "123",
    company_id: "company123",
    duration:123,
    trial_duration:123,
    start_date:123,
    licence_fee:12,
    price_id:"123",
    currency:"usd",
    social_contribution_fee:"asd",
    licence_billing_cycle:"2",
    customer_id: "customer123",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("SubscriptionService", (): void =>
{
    let billingService: SubscriptionService;
    let result: ISubscription;
    const body: Partial<ISubscription> = { subscription_id: "Test Company" };
    const options: FindOptions = {};

    beforeEach((): void =>
    {
        billingService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as SubscriptionService;
    });

    describe("create", (): void =>
    {
        it("should create a company successfully", async (): Promise<void> =>
        {
            mockCreate.mockResolvedValue(subscription);

            result = await billingService.create(body, options);

            expect(result).toEqual(subscription);
            expect(mockCreate).toHaveBeenCalledWith(body, options);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a company successfully", async (): Promise<void> =>
        {

            mockUpdate.mockResolvedValue(subscription);

            result = await billingService.update(body);

            expect(result).toEqual(subscription);
            expect(mockUpdate).toHaveBeenCalledWith(body);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a company by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };

            mockFetchById.mockResolvedValue(subscription);

            result = await billingService.fetchById(params);

            expect(result).toEqual(subscription);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all companies with pagination", async (): Promise<void> =>
        {
            const params = {};
            const paginatedResult: IPaginatedResult<ISubscription> = {
                data: [
                    {
                        ...subscription
                    }
                ],
                pages: {
                    current: 1,
                    next: 1,
                    prev: 1,
                    hasNext: true,
                    hasPrev: true,
                    total_pages: 3,
                    total_items: 3
                }
            };

            mockFetchAll.mockResolvedValue(paginatedResult);

            const result: IPaginatedResult<ISubscription> = await billingService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
