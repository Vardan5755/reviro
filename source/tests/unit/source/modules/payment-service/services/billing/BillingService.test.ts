import { IById } from "@common/io/ICustomService";
import { BillingService } from "@modules/payment-service/services/billing/BillingService";
import { IBilling } from "@modules/payment-service/services/io/IBilling";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

const billing: IBilling = {
    billing_id: "123",
    company_id: "company123",
    customer_id: "customer123",
    street:"street",
    city:"city",
    country:"country",
    postcode:"asd",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("BillingService", (): void =>
{
    let billingService: BillingService;
    let result: IBilling;
    const body: Partial<IBilling> = { street: "Test Company" };
    const options: FindOptions = {};

    beforeEach((): void =>
    {
        billingService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as BillingService;
    });

    describe("create", (): void =>
    {
        it("should create a company successfully", async (): Promise<void> =>
        {
            mockCreate.mockResolvedValue(billing);

            result = await billingService.create(body, options);

            expect(result).toEqual(billing);
            expect(mockCreate).toHaveBeenCalledWith(body, options);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a company successfully", async (): Promise<void> =>
        {
            const options: FindOptions = { where: { id: "123" } };

            mockUpdate.mockResolvedValue(billing);

            result = await billingService.update(body, options);

            expect(result).toEqual(billing);
            expect(mockUpdate).toHaveBeenCalledWith(body, options);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a company by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };

            mockFetchById.mockResolvedValue(billing);

            result = await billingService.fetchById(params, options);

            expect(result).toEqual(billing);
            expect(mockFetchById).toHaveBeenCalledWith(params, options);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all companies with pagination", async (): Promise<void> =>
        {
            const params = {};
            const paginatedResult: IPaginatedResult<IBilling> = {
                data: [
                    {
                        ...billing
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

            const result: IPaginatedResult<IBilling> = await billingService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
