import { IById } from "@common/io/ICustomService";
import { ShippingService } from "@modules/payment-service/services/shipping/ShippingService";
import { IShipping } from "@modules/payment-service/services/io/IShipping";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

const shipping: IShipping = {
    shipping_id: "123",
    company_id: "company123",
    customer_id: "customer123",
    street:"street",
    city:"city",
    country:"country",
    postcode:"asd",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("ShippingService", (): void =>
{
    let billingService: ShippingService;
    let result: IShipping;
    const body: Partial<IShipping> = { street: "Test Company" };
    const options: FindOptions = {};

    beforeEach((): void =>
    {
        billingService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as ShippingService;
    });

    describe("create", (): void =>
    {
        it("should create a company successfully", async (): Promise<void> =>
        {
            mockCreate.mockResolvedValue(shipping);

            result = await billingService.create(body, options);

            expect(result).toEqual(shipping);
            expect(mockCreate).toHaveBeenCalledWith(body, options);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a company successfully", async (): Promise<void> =>
        {
            mockUpdate.mockResolvedValue(shipping);

            result = await billingService.update(body);

            expect(result).toEqual(shipping);
            expect(mockUpdate).toHaveBeenCalled();
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a company by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };

            mockFetchById.mockResolvedValue(shipping);

            result = await billingService.fetchById(params);

            expect(result).toEqual(shipping);
            expect(mockFetchById).toHaveBeenCalled();
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all companies with pagination", async (): Promise<void> =>
        {
            const params = {};
            const paginatedResult: IPaginatedResult<IShipping> = {
                data: [
                    {
                        ...shipping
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

            const result: IPaginatedResult<IShipping> = await billingService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
