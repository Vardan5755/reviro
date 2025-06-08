import {IById} from '@common/io/ICustomService';
import {ICustomerOrder} from '@modules/fulfillment-service/services/customer-order/io/ICustomerOrder';
import {CustomerOrderService} from '@modules/fulfillment-service/services/customer-order/CustomerOrderService';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {FindOptions} from 'sequelize';

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("CustomerOrderService", (): void => {
    let itemService: CustomerOrderService;
    let result: ICustomerOrder;

    const customerOrder = {
        customer_order_id: "123",
        customer_id: "123",
        company_id: "123",
        location_id: "123",
        amount: 12,
        priority: "1-7",
        status: "active",
        items: {} as any,
    };

    const createdItem: ICustomerOrder = {
        customer_order_id: "123",
        customer_order_short_id: "1",
        customer_id: "123",
        company_id: "123",
        partner_id: "123",
        tracking_id: "123",
        location_id: "123",
        image: "asdas",
        priority: "1-7",
        status: "active",
        items: {} as any,
        created_at: Date.now(),
        updated_at: Date.now()
    };

    const params: Partial<IById> = {id: "123"};

    beforeEach((): void => {
        itemService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as CustomerOrderService;
    });

    describe("create", (): void => {
        it("should create a item successfully", async (): Promise<void> => {
            mockCreate.mockResolvedValue(createdItem);

            result = await itemService.create(customerOrder);

            expect(result).toEqual(createdItem);
            expect(mockCreate).toHaveBeenCalledWith(customerOrder);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void => {
        it("should update a item successfully", async (): Promise<void> => {
            mockUpdate.mockResolvedValue(createdItem);

            result = await itemService.update(customerOrder);

            expect(result).toEqual(createdItem);
            expect(mockUpdate).toHaveBeenCalledWith(customerOrder);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void => {
        it("should fetch a item by id", async (): Promise<void> => {
            mockFetchById.mockResolvedValue(createdItem);

            result = await itemService.fetchById(params);

            expect(result).toEqual(createdItem);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void => {
        it("should fetch all items" +
            " with pagination", async (): Promise<void> => {
            const params = {};
            const options: FindOptions = {};
            const paginatedResult: IPaginatedResult<ICustomerOrder> = {
                data: [createdItem],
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

            const result: IPaginatedResult<ICustomerOrder> = await itemService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
